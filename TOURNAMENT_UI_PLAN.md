# Trading Tournament: UI Plan (User Panel and Admin Panel)

This file describes what each screen looks like. API calls, data types and error codes are in `TOURNAMENT_FRONTEND_PLAN.md`.

All screens use the same example: $10 entry, $1,000 demo balance, 20% block, $5 unblock fee, 2 unblocks, $2,600 total prizes.

## 1. Screen list

| # | Panel | Screen | Route |
| --- | --- | --- | --- |
| U1 | User | Tournament list | `/tournaments` |
| U2 | User | Tournament detail, before start | `/tournaments/:id` |
| U3 | User | Join dialog | Opens on U2 |
| U4 | User | Tournament detail, live | `/tournaments/:id` |
| U5 | User | Account blocked and unblock dialog | `/tournaments/:id` |
| U6 | User | Final results | `/tournaments/:id` |
| U7 | User | My tournaments | `/my-tournaments` |
| U8 | User | Wallet | `/wallet` |
| A1 | Admin | Tournament list | `/admin/tournaments` |
| A2 | Admin | Create / edit tournament | `/admin/tournaments/new`, `/admin/tournaments/:id/edit` |
| A3 | Admin | Tournament detail | `/admin/tournaments/:id` |
| A4 | Admin | Withdrawals | `/admin/withdrawals` |

Admin routes are a suggestion; follow the existing admin panel's naming.

## 2. Navigation

**User sidebar:** add a "Tournaments" group with Tournaments, My tournaments and Wallet.

**User header:** add a wallet chip (`$40.00`) that opens the wallet.

**Admin sidebar:** add a "Tournaments" group with All tournaments and Withdrawals. Show a count of pending withdrawals. Hide the group from users without the `TOURNAMENT` permission.

## 3. Visual style

Use the existing ChronosX colours, fonts and components first. Where nothing suitable exists, use these values:

| Use | Light | Dark |
| --- | --- | --- |
| Page background | `#F1F5F9` | `#0B1120` |
| Card | `#FFFFFF` | `#111827` |
| Border | `#E2E8F0` | `#1F2937` |
| Main text | `#0F172A` | `#F8FAFC` |
| Secondary text | `#475569` | `#94A3B8` |
| Primary button | `#4F46E5`, white text | `#4F46E5`, white text |
| Profit / success text | `#047857` | `#34D399` |
| Warning text | `#B45309` | `#FBBF24` |
| Loss / blocked text | `#BE123C` | `#FB7185` |

- Cards: 12px corners, 1px border, 20px padding. 24px gap between sections.
- Page title 24px, section title 18px, body 14px, countdown digits 32px.
- Use equal-width digits for money, countdowns and tables so numbers don't jump as they update.
- One primary button per screen area. Cancel and disqualify use a red outline.
- Never rely on colour alone: PnL always has `+` or `-`, and every status has a text label.

### Status labels

| Status | Label | Colour |
| --- | --- | --- |
| `DRAFT` (admin only) | Draft | Grey |
| `OPEN`, entries open | Open for entry | Green |
| `OPEN`, entries closed | Starting soon | Blue |
| `LIVE` | Live | Red dot |
| `SETTLING` | Calculating results | Amber |
| `COMPLETED` | Completed | Grey |
| `CANCELLED` | Cancelled | Grey |
| Entry `PROVISIONING` | Creating account | Blue |
| Entry `ACTIVE` | Active | Green |
| Entry `BLOCKING`, `BLOCKED` | Blocked | Red |
| Entry `DISQUALIFIED` | Disqualified | Grey |
| Entry `REFUNDED` | Refunded | Grey |

---

# Part A: User Panel

## U1. Tournament list

```
Tournaments
[ Upcoming ] [ Live ] [ Completed ]

┌───────────────────────────────┐  ┌───────────────────────────────┐
│ ● Open for entry              │  │ ● Open for entry              │
│ December Cup                  │  │ New Year Challenge            │
│                               │  │                               │
│ $2,600 total prizes           │  │ $5,000 total prizes           │
│ Entry $10  ·  Demo $1,000     │  │ Entry $25  ·  Demo $5,000     │
│ 3 trading days  ·  54 joined  │  │ 5 trading days  ·  12 joined  │
│                               │  │                               │
│ Starts in 1d 04h 15m          │  │ Starts in 20d 02h 10m         │
│ [ View tournament ]           │  │ [ View tournament ]           │
└───────────────────────────────┘  └───────────────────────────────┘
```

- If the user has joined, show a "Joined" label and change the button to "Open my tournament".
- Live cards show "Ends in …". Completed cards show the winner and the user's rank.
- Empty states: "No upcoming tournaments. Check back soon.", "No tournament is live right now.", "No completed tournaments yet."

## U2. Tournament detail, before start

```
← Tournaments
┌──────────────────────────────────────────────────────────────────────┐
│ ● Open for entry                                                     │
│ December Cup                                                         │
│                                                                      │
│ STARTS IN        01 days : 04 hrs : 15 min : 09 sec                  │
│ Thu 17 Dec, 1:30 PM  →  Tue 22 Dec, 1:30 AM (IST)  ·  3 trading days │
│                                                                      │
│ Entries close Thu 17 Dec, 1:00 PM                 [ Join for $10 ]   │
└──────────────────────────────────────────────────────────────────────┘
┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│ Total prizes│ │ Demo balance│ │ Entry fee   │ │ Joined      │
│ $2,600      │ │ $1,000      │ │ $10         │ │ 54          │
└─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘
┌─ Prizes ───────────────────────┐ ┌─ Rules ─────────────────────────┐
│ 1st   $1,000                   │ │ Ranking is by profit at the end │
│ 2nd     $750                   │ │ Blocked at $800 (20% loss)      │
│ 3rd     $500                   │ │ Pay $5 to continue, 2 times max │
│ 4th     $250                   │ │ Unblocking adds no balance      │
│ 5th     $100                   │ │ Blocked at the end: no prize    │
└────────────────────────────────┘ └─────────────────────────────────┘
```

The button depends on the user's state:

| State | Button area |
| --- | --- |
| Can join | "Join for $10" |
| Entries closed | Disabled "Entries closed" |
| Tournament full | Disabled "Tournament full" |
| Account being created | Spinner and "Creating your demo account…" |
| Joined | Green "You're in" and a "Show MT5 login" button |
| Account creation failed | "We couldn't create your account. Your fee was refunded." and "Try again" |

After joining, the credentials box appears above the prizes:

```
┌─ Your MT5 demo account ──────────────────────────────────────────────┐
│ Broker   FIFO Markets            Server    FIFO-Demo          [Copy] │
│ Login    10234567       [Copy]   Password  ••••••••    [Show] [Copy] │
│ Trading opens when the tournament starts.                            │
└──────────────────────────────────────────────────────────────────────┘
```

## U3. Join dialog

```
┌─ Join December Cup ───────────────────────┐
│ Entry fee                          $10.00 │
│ Your wallet                        $50.00 │
│ Wallet after joining               $40.00 │
│ ───────────────────────────────────────── │
│ You get a demo account with $1,000.       │
│                                           │
│ If your equity falls to $800 (20% loss),  │
│ your account is blocked and open trades   │
│ are closed. You can pay $5 to continue    │
│ with the remaining balance, up to 2 times.│
│ Accounts still blocked at the end can't   │
│ win a prize.                              │
│                                           │
│ [ ] I understand and accept the rules     │
│                                           │
│              [ Cancel ]  [ Pay $10 ]      │
└───────────────────────────────────────────┘
```

- "Pay $10" stays disabled until the box is ticked. The box is never ticked in advance.
- "Wallet after joining" is a preview. After payment, show the balance the API returns.
- Not enough funds: show "You need $6.00 more" and replace the pay button with "Add funds".
- While paying: the button shows a spinner and the dialog can't be closed.
- On error: show the message inside the dialog and keep it open.

## U4. Tournament detail, live

```
┌──────────────────────────────────────────────────────────────────────┐
│ ● Live   December Cup                                                │
│ ENDS IN        02 days : 11 hrs : 42 min : 18 sec                    │
└──────────────────────────────────────────────────────────────────────┘
┌─ My account ─────────────────────────────────────────────── Active ──┐
│ Equity            Profit / loss      Rank          Unblocks used     │
│ $1,084.20         +$84.20            #12 of 54     0 of 2            │
│                                                                      │
│ Blocked at $800                                          Now $1,084  │
│ ├────────────────────────────────────────────────●────────┤          │
│                                                                      │
│ Updated 12 s ago                              [ Show MT5 login ]     │
└──────────────────────────────────────────────────────────────────────┘
┌─ Leaderboard ─────────────────────────────── [ Search trader… ] ─────┐
│ Rank   Trader          Equity        Profit / loss     Prize         │
│ 1      Ra***l K.       $1,240.50     +$240.50          $1,000        │
│ 2      Am***a S.       $1,198.00     +$198.00          $750          │
│ …                                                                    │
│ 12     You             $1,084.20     +$84.20           –             │
│ 48     Vi***y P.       $798.10       -$201.90          –   Blocked   │
└──────────────────────────────────────────────────────────────────────┘
```

- **Distance to block:** the bar is normal above a 5% gap, amber within 5% of the block level, with the text "Close to your block level".
- **My row:** highlighted. If it is on another page, pin it to the bottom of the table.
- **Prize column:** titled "Current prize" while live, because ranks can still change.
- **Old data:** if equity is more than 60 seconds old, show "Waiting for new prices" in amber.
- **Market closed:** show a "Market closed" label beside the countdown. The countdown keeps running.
- **Not joined:** hide "My account" and show the leaderboard only.

## U5. Account blocked

The blocked card replaces "My account":

```
┌─ Your account is blocked ────────────────────────────────────────────┐
│ Equity fell to $798.40, below your limit of $800.                    │
│ Open trades were closed and trading is off.                          │
│                                                                      │
│ Pay $5 to continue with $798.40. You can do this 2 more times.       │
│                                              [ Unblock for $5 ]      │
└──────────────────────────────────────────────────────────────────────┘
```

```
┌─ Unblock your account ────────────────────┐
│ Unblock fee                         $5.00 │
│ Your wallet                        $40.00 │
│ ───────────────────────────────────────── │
│ You continue with                 $798.40 │
│ New block level                   $638.72 │
│ Unblocks left after this                1 │
│                                           │
│ No balance is added. Your ranking still   │
│ counts from $1,000.                       │
│                                           │
│              [ Cancel ]  [ Pay $5 ]       │
└───────────────────────────────────────────┘
```

| State | Show |
| --- | --- |
| Trades still closing | "Blocking your account and closing open trades…", no button |
| Not enough funds | "Add funds" instead of "Pay $5" |
| Unblocks used up | "You have used all your unblocks. You stay on the leaderboard but can't win a prize." No button |
| Payment succeeded | Return to "My account" with "You can trade again" |
| Broker failed | "We couldn't unblock your account. Your $5 was refunded." Keep the button |

Don't add urgency timers, flashing or repeated pop-ups to this screen. Paying must be a clear choice, and "Cancel" must be as easy to find as "Pay".

The new block level is a preview: `equity × (1 − block_percent / 100)`. After payment, show the value from the API.

## U6. Final results

```
┌──────────────────────────────────────────────────────────────────────┐
│ Completed   December Cup                                             │
│                                                                      │
│   2nd                     1st                     3rd                │
│   Am***a S.               Ra***l K.               Jo***n D.          │
│   +$198.00                +$240.50                +$176.30           │
│   $750                    $1,000                  $500               │
└──────────────────────────────────────────────────────────────────────┘
┌─ Your result ────────────────────────────────────────────────────────┐
│ Rank #4 of 54     Profit +$151.00     Prize $250 added to wallet     │
│                                                   [ Open wallet ]    │
└──────────────────────────────────────────────────────────────────────┘
[ Final standings table ]
```

- No prize: "You finished #12 of 54 with +$84.20." Don't add a joke or a sales message.
- While settling: "Calculating final results. This can take a few minutes."
- Cancelled: show the reason if available, and "Your fees were refunded to your wallet."

## U7. My tournaments

```
My tournaments
Tournament        Status       My account   Profit / loss   Rank   Prize
December Cup      Live         Active       +$84.20         #12    –       [Open]
November Cup      Completed    Finished     +$151.00        #4     $250    [Open]
```

Empty state: "You haven't joined a tournament yet." with a "Browse tournaments" button.

The `my-entries` response needs the tournament's title and status for this table. Agree on these fields with the backend.

## U8. Wallet

```
┌─ Available ────────────┐  ┌─ Pending withdrawal ───┐
│ $40.00                 │  │ $0.00                  │
│ [ Deposit ] [ Withdraw]│  │                        │
└────────────────────────┘  └────────────────────────┘
[ Transactions ] [ Deposits ] [ Withdrawals ]

Date              Type            Details             Amount    Balance
16 Dec, 2:10 PM   Entry fee       December Cup       -$10.00     $40.00
16 Dec, 1:55 PM   Deposit         USDT               +$50.00     $50.00
```

- **Deposit dialog:** amount and network, then "Continue to payment". On return, show "Confirming your payment" until the deposit is marked complete.
- **Withdraw dialog:** amount with a "Max" button, network and address. Show the minimum amount. Add a review step that repeats the full address and says "Check the address and network. Crypto sent to the wrong address can't be recovered."
- **Withdrawal status:** Pending, Approved (with transaction hash) or Rejected (with reason).
- This wallet is separate from AI credits. Say so under the page title: "For tournament fees and prizes. AI credits are separate."

---

# Part B: Admin Panel

## A1. Tournament list

```
Tournaments                                      [ + Create tournament ]
[ All ] [ Draft ] [ Open ] [ Live ] [ Completed ] [ Cancelled ]

Title           Status   Starts          Ends            Joined  Entry  Prizes
December Cup    Live     17 Dec 1:30 PM  22 Dec 1:30 AM  54      $10    $2,600  [Open]
January Cup     Draft    –               –               –       $10    $2,600  [Edit]
```

## A2. Create / edit tournament

A single page with five sections. A live summary stays on the right on desktop and moves below the form on mobile.

```
Create tournament                                  ┌─ Summary ───────────┐
                                                   │ December Cup        │
1. Basics                                          │                     │
   Title         [ December Cup               ]    │ Trading days        │
   Description   [                            ]    │ Thu 17 Dec          │
                                                   │ Fri 18 Dec          │
2. Schedule (UTC)                                  │ Mon 21 Dec          │
   Entries open  [ 16 Dec 2026 ] [ 06:00 ]         │                     │
   Entries close [ 17 Dec 2026 ] [ 07:30 ]         │ Ends                │
   Start         [ 17 Dec 2026 ] [ 08:00 ]         │ Mon 21 Dec 20:00 UTC│
   Market-open days  [ 3 ]                         │ Tue 22 Dec 01:30 IST│
   Daily end time    [ 20:00 ]                     │                     │
   Holidays          [ + Add date ]                │ Account blocks at   │
                                                   │ $800 → $640 → $512  │
3. Entry                                           │                     │
   Entry fee     [ 10   ]  Demo balance [ 1000 ]   │ Total prizes $2,600 │
   Leverage      [ 100  ]                          │                     │
   Min entries   [ 10   ]  Max entries  [      ]   └─────────────────────┘

4. Block rules
   Block at loss of [ 20 ] %   Unblock fee [ 5 ]   Max unblocks [ 2 ]

5. Prizes
   1st [ 1000 ]   2nd [ 750 ]   3rd [ 500 ]   4th [ 250 ]   5th [ 100 ]
   [ + Add prize ]

                                   [ Save draft ]  [ Publish ]
```

Help text under fields:

| Field | Help text |
| --- | --- |
| Market-open days | "Monday to Friday. Weekends and the holidays you add are skipped." |
| Min entries | "If fewer people join, the tournament is cancelled and everyone is refunded." |
| Max entries | "Leave empty for no limit." |
| Block at loss of | "Trading stops when equity falls by this much." |
| Max unblocks | "0 means a blocked account can't continue." |
| Prizes | "You pay these amounts no matter how many people join." |

- Show validation errors under the field, and move to the first error on submit.
- Publish opens a confirmation with dates, fees, block rules and prizes: "Users will be able to see this tournament."
- After the first entry, lock fees, balance, block rules and prizes, with the note "Locked because users have already joined."

## A3. Tournament detail

```
← Tournaments
December Cup   ● Live   Ends in 2d 11h 42m              [ Cancel tournament ]

┌──────────┐ ┌─────────────┐ ┌──────────────┐ ┌──────────┐ ┌──────────────┐
│ Entries  │ │ Entry fees  │ │ Unblock fees │ │ Prizes   │ │ Blocked now  │
│ 54       │ │ $540        │ │ $35          │ │ $2,600   │ │ 6            │
└──────────┘ └─────────────┘ └──────────────┘ └──────────┘ └──────────────┘

[ Accounts ] [ Settings ] [ History ]

[ Search name, email or login ]   Status [ All ▾ ]
Rank  Trader        MT5 login   Equity      Profit/loss  Status   Unblocks
1     Rahul K.      10234567    $1,240.50   +$240.50     Active   0 of 2    ⋯
48    Vijay P.      10234581    $798.10     -$201.90     Blocked  0 of 2    ⋯
```

- The row menu has "View history" and "Disqualify". Disqualify needs a reason and is hidden once results are published.
- Equity, profit and rank are read-only everywhere.
- **Cancel** needs a reason. The dialog shows the amount: "54 users will be refunded $575 in entry and unblock fees. This can't be undone."
- **Settings tab:** the values from A2, read-only, with Edit when changes are allowed.
- **History tab:** time, who (or "System"), action and details.
- Show a warning banner when something needs attention, such as "3 accounts are still being created" or "Equity hasn't updated for 2 minutes".

## A4. Withdrawals

```
Withdrawals
[ Pending 3 ] [ Approved ] [ Rejected ]

Requested         User                Amount    Network   Address
16 Dec, 4:20 PM   rahul@example.com   $250.00   TRC20     TX9a…4kQ2 [Copy]   [Approve] [Reject]
```

- **Approve:** shows the amount, network and full address. Needs the transaction hash of a payment the admin has already sent. Button: "Mark as paid".
- **Reject:** needs a reason, with the note "The user will see this reason and the money returns to their wallet."

---

# Part C: Shared behaviour

## Loading, empty and error

| State | Design |
| --- | --- |
| First load | Grey placeholder blocks in the shape of the page |
| Background refresh | Update values in place; no spinner |
| Refresh failed | Keep old data and show "Reconnecting…" |
| Page failed | "We couldn't load this page." with "Try again" |
| Success | Short toast, e.g. "You joined December Cup" |

## Mobile

- Countdown stays at the top and wraps to four boxes.
- The Join button sticks to the bottom of the screen before the start.
- Stat cards become two per row.
- User leaderboard shows rank, trader and profit; tap a row for equity and prize.
- Other tables become cards. Dialogs open full width from the bottom.
- Buttons are at least 44px high.

## Accessibility

- Text contrast is at least 4.5:1 in light and dark mode.
- Every action works with a keyboard. Dialogs keep focus inside and return it on close.
- Screen readers announce status changes such as "Account blocked", but not every countdown second.
- Respect the device's reduced-motion setting.

## Components to build

| Shared | User | Admin |
| --- | --- | --- |
| `StatusBadge`, `Countdown`, `StatCard`, `Money`, `DataTable`, `ConfirmDialog`, `EmptyState` | `TournamentCard`, `PrizeTable`, `RulesPanel`, `JoinDialog`, `CredentialsBox`, `AccountCard`, `BlockLevelBar`, `BlockedCard`, `UnblockDialog`, `Leaderboard`, `ResultPodium`, `DepositDialog`, `WithdrawDialog` | `TournamentForm`, `SchedulePreview`, `PrizeEditor`, `EntriesTable`, `AuditLog`, `WithdrawalReview` |

## Build order

1. Shared components and wallet (U8).
2. Admin create and list (A1, A2).
3. User list, detail and join (U1, U2, U3).
4. Live screen and unblock (U4, U5).
5. Results and my tournaments (U6, U7).
6. Admin detail and withdrawals (A3, A4).

## Done when

- Every screen has been checked in light mode, dark mode and at 375px width.
- Every state in the U2 and U5 tables has been seen on screen.
- A new user can join, find their MT5 login and explain the block rule without help.
