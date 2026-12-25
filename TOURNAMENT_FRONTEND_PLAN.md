# Trading Tournament: Frontend Plan

## 1. User journey

1. User opens a tournament and sees prizes, rules and a countdown to the start.
2. They add USDT to their wallet, pay the entry fee and receive a FIFO Markets demo account.
3. When the tournament starts, the countdown switches to time remaining and they trade in MT5.
4. If they lose too much, the account is blocked. They can pay the unblock fee to continue with the remaining balance.
5. When it ends, they see the final ranking. Winners see the prize in their wallet.

## 2. API basics

- Base path `/api/v1`, with the access token on every request.
- Success: `{ "success": true, "message": "…", "data": … }`
- Error: `{ "success": false, "message": "…", "error_code": "…" }`. Use `error_code` for logic and `message` for display.
- Times are UTC ISO strings. Show them in the user's local time with the timezone label.
- Show balances and PnL exactly as the API returns them; don't calculate them in the browser.

### Data types

```ts
type TournamentStatus = "OPEN" | "LIVE" | "SETTLING" | "COMPLETED" | "CANCELLED"; // admin also sees "DRAFT"
type EntryStatus = "PROVISIONING" | "ACTIVE" | "BLOCKING" | "BLOCKED" | "DISQUALIFIED" | "REFUNDED";

interface Tournament {
  id: string; title: string; description?: string; status: TournamentStatus;
  server_time: string; reg_start_at: string; reg_end_at: string; start_at: string; end_at: string;
  trading_days: number; market_open: boolean; entry_open: boolean;
  entry_fee: number; demo_balance: number; prizes: number[];
  block_percent: number; unblock_fee: number; max_unblocks: number;
  entries_count: number; my_entry: MyEntry | null;
}

interface MyEntry {
  id: string; status: EntryStatus;
  equity: number | null; equity_at: string | null; pnl: number | null; rank: number | null;
  block_level: number | null; unblocks_used: number; can_unblock: boolean;
}

interface LeaderboardRow {
  rank: number; trader: string; equity: number; pnl: number;
  status: EntryStatus; prize: number; is_me: boolean;
}

interface Wallet { available: number; pending_withdrawal: number; }
```

Main calls (responses shown are the `data` field):

| Call | Body | Returns |
| --- | --- | --- |
| `POST /tournament/{id}/enter` | None | `entry_id`, `status`, `fee_charged`, `wallet_available` |
| `POST /tournament/my-entries/{entry_id}/unblock` | None | `status`, `fee_charged`, `equity`, `block_level`, `unblocks_left`, `wallet_available` |
| `GET /tournament/my-entries/{entry_id}/credentials` | None | `login`, `password`, `server`, `platform` |
| `GET /tournament/{id}/leaderboard` | Query: `page`, `limit`, `search` | `items`, `total`, `updated_at` |
| `POST /deposit/create` | `amount`, `currency`, `chain`, `purpose: "wallet"` | `checkout_url`, `deposit_id`, `status` |
| `POST /wallet/withdrawals` | `amount`, `currency`, `network`, `address` | The withdrawal |

### Suggested components

`TournamentCard`, `Countdown`, `PrizeTable`, `RulesPanel`, `JoinDialog`, `AccountCard`, `BlockLevelBar`, `CredentialsBox`, `BlockedCard`, `UnblockDialog`, `Leaderboard`, `WalletSummary`, `DepositForm`, `WithdrawForm`, `TransactionTable`. Admin: `TournamentForm`, `SchedulePreview`, `PrizeEditor`, `EntriesTable`, `WithdrawalTable`.

## 3. Client pages

| Route | Page | Endpoints |
| --- | --- | --- |
| `/tournaments` | List with tabs: Upcoming, Live, Completed | `GET /tournament` |
| `/tournaments/:id` | Detail, countdown, join, my account, leaderboard | `GET /tournament/{id}`, `GET /tournament/{id}/leaderboard` |
| `/my-tournaments` | My accounts and results | `GET /tournament/my-entries` |
| `/wallet` | Balance, deposit, withdraw, transactions | `/wallet/*`, `POST /deposit/create` |

### 3.1 Tournament detail

The main page. What it shows depends on `status` and `my_entry.status`:

| Tournament | My entry | Show |
| --- | --- | --- |
| `OPEN` | None | Countdown to start, prizes, rules, "Join for $10". If `entry_open` is false, show "Entries closed" |
| `OPEN` | `PROVISIONING` | "Creating your demo account…", refetch every 5 s |
| `OPEN` | `ACTIVE` | Countdown to start, credentials, "Trading opens at the start" |
| `LIVE` | None | Countdown to end, leaderboard, "Entries closed" |
| `LIVE` | `ACTIVE` | Countdown to end, my account card, leaderboard |
| `LIVE` | `BLOCKING` | "Account blocked, closing open trades…" |
| `LIVE` | `BLOCKED` | Blocked card with the unblock button |
| `SETTLING` | Any | "Calculating final results…" |
| `COMPLETED` | Any | Final standings, my rank and prize |
| `CANCELLED` | Any | Cancelled message; say fees were refunded if the user joined |
| Any | `DISQUALIFIED` | Disqualified message |
| Any | `REFUNDED` | "We couldn't create your account. Your fee was refunded." Allow joining again while `entry_open` is true |

### 3.2 Countdown

- Before the start: "Starts in 2d 04h 15m 09s", using `start_at`.
- While live: "Ends in …", using `end_at`.
- Work out `offset = server_time − browser time` on each fetch and count down with it, so a wrong device clock does not matter.
- At zero, refetch every 3 seconds until `status` changes. Show "Starting…" or "Finishing…" meanwhile.
- When `market_open` is false, show "Market closed" beside the countdown. The countdown keeps running over weekends.
- Show the number of trading days next to the dates.

### 3.3 Join dialog

1. Show the entry fee, wallet balance and demo balance.
2. Show the rules in plain words, filled from the API: "If your equity falls to $800 (20% loss), your account is blocked and open trades are closed. You can pay $5 to continue with the remaining balance, up to 2 times. Accounts still blocked at the end can't win a prize."
3. Require a checkbox to accept the rules.
4. If the balance is too low, replace the pay button with "Add funds".
5. Disable the button while the request runs, then show the new entry.

### 3.4 My account card

- Equity, PnL, rank, and "Updated 12 s ago" from `equity_at`.
- A bar showing how close equity is to `block_level`. Turn it amber near the level.
- Unblocks used out of `max_unblocks`.
- Credentials: login, server, hidden password with show and copy buttons. Load the password only when the user clicks show, and never store it in the browser.

### 3.5 Blocked card

- "Your account is blocked. Equity fell to $798.40, below your limit of $800."
- If `can_unblock` is true: "Pay $5 to continue with $798.40. You can do this 2 more times."
- The confirm dialog states that the balance is not topped up and shows the new block level.
- If no unblocks are left: "You have used all your unblocks for this tournament."
- After payment, refetch the detail and the wallet.

### 3.6 Leaderboard

- Columns: rank, trader, equity, PnL, prize. Highlight the user's own row and label blocked accounts.
- Refresh every 15 seconds while live. Stop when the tab is hidden and when the tournament completes.
- If a refresh fails, keep the last data and show "Reconnecting…".

### 3.7 Wallet

- **Balance:** available and pending withdrawal.
- **Deposit:** enter an amount, call `POST /deposit/create` with `"purpose": "wallet"`, then open `checkout_url`. On return to `/wallet?payment_status=success`, show "Confirming your payment" and refetch `/wallet/deposits` until it completes. Do not treat the return link as proof of payment.
- **Withdraw:** amount, network, address; then a list with status and rejection reason.
- **Transactions:** deposits, entry fees, unblock fees, prizes, refunds and withdrawals.

## 4. Admin pages

Show only to users with the `TOURNAMENT` permission. Paths below start with `/admin`.

| Page | Endpoints |
| --- | --- |
| Tournament list | `GET /tournament` |
| Create / edit | `POST /tournament`, `PUT /tournament/{id}`, `POST /tournament/preview-schedule`, `POST /tournament/{id}/publish` |
| Tournament detail | `GET /tournament/{id}`, and its `/summary`, `/entries`, `/audit-log` |
| Withdrawals | `GET /wallet/withdrawals`, approve, reject |

### 4.1 Create form

| Section | Fields |
| --- | --- |
| Basics | Title, description |
| Schedule | Registration start and end, tournament start, number of market-open days, daily end time, holidays |
| Entry | Entry fee, demo balance, leverage, minimum and maximum entries |
| Block rules | Block percentage, unblock fee, maximum unblocks |
| Prizes | One row per rank with add and remove; show the total |

- Call `preview-schedule` when the schedule changes and show the result: "Trading days: Thu 17, Fri 18, Mon 21 Dec. Ends Mon 21 Dec, 20:00 UTC."
- Show a block example as the admin types: "Blocks at $800, then $640, then $512."
- Save as draft, then Publish with a confirmation.
- After the first entry, make fees, prizes, balance and block rules read-only and explain why.

### 4.2 Tournament detail

- **Summary:** entries, entry fees, unblock fees, total prizes, active and blocked accounts.
- **Accounts table:** trader, login, equity, PnL, status, unblocks used. Includes disqualify, which needs a reason.
- **Cancel:** needs a reason, and the dialog says all fees will be refunded.
- **History:** the audit log.
- Equity, PnL and ranks are read-only.

### 4.3 Withdrawals

Tabs for Pending, Approved and Rejected. Approve needs a transaction hash; reject needs a reason.

## 5. Live updates

Use the existing notification socket, `/api/v1/ws/notifications`, with category `tournament`. Treat events as a prompt to refetch, and keep polling, because some events may arrive only in the notification list.

| Event | Refetch |
| --- | --- |
| `entry_confirmed`, `entry_refunded`, `account_blocked`, `account_unblocked` | Tournament detail, wallet |
| `tournament_started`, `tournament_completed`, `tournament_cancelled` | Tournament detail, leaderboard |
| `prize_credited`, `withdrawal_approved`, `withdrawal_rejected` | Wallet |

While live, also refetch the tournament detail every 15 seconds.

## 6. Error messages

| `error_code` | Show |
| --- | --- |
| `INSUFFICIENT_BALANCE` | "You need more funds", with an "Add funds" button |
| `ENTRY_CLOSED` | "Entries are closed", then refetch |
| `ALREADY_JOINED` | Open the user's entry |
| `TOURNAMENT_FULL` | "This tournament is full" |
| `NOT_BLOCKED` | Refetch the entry |
| `UNBLOCK_LIMIT_REACHED` | "You have used all your unblocks" |
| `TOURNAMENT_NOT_LIVE` | "The tournament has ended", then refetch |
| `BROKER_UNAVAILABLE` | "The broker isn't responding. Any fee charged will be refunded." |

## 7. Build order

1. Wallet page.
2. Admin create, edit and detail.
3. Tournament list, detail, countdown and join.
4. My account card, blocked card and unblock.
5. Leaderboard, results and notifications.

The backend runs with a mock broker, so all of this can be built before FIFO Markets access is ready.

## 8. Test checklist

- The countdown is right with the device clock set 10 minutes wrong, and switches from start to end without a page reload.
- Double-clicking Join or Unblock charges once.
- Every row in the table in 3.1 has been seen on screen.
- A blocked user with no unblocks left sees no pay button.
- A deposit shows as confirmed only after the backend marks it completed.
- All pages work on mobile widths.
