export const SAMPLE_EMAIL_TEMPLATES = [
  {
    id: "tpl-1",
    name: "FindMyAITool",
    category: "Product Directory",
    subject: "Stop Wasting Time Searching for AI Tools - FindMyAITool",
    description: "AI directory and tools showcase email template",
    html_content: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    .header { background: linear-gradient(135deg, #a855f7 0%, #ec4899 100%); padding: 36px 20px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0; font-size: 13px; opacity: 0.9; text-transform: uppercase; letter-spacing: 1px; }
    .badge { display: inline-block; background: rgba(255,255,255,0.25); color: #fff; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; margin-top: 14px; text-transform: uppercase; }
    .content { padding: 32px 28px; text-align: center; }
    .headline { font-size: 22px; font-weight: 800; color: #111827; margin-bottom: 12px; line-height: 1.3; }
    .subtext { font-size: 14px; color: #4b5563; line-height: 1.6; margin-bottom: 24px; }
    .stats-row { display: flex; justify-content: space-around; background: #faf5ff; border: 1px solid #f3e8ff; border-radius: 12px; padding: 16px; margin-bottom: 24px; }
    .stat-item { text-align: center; flex: 1; }
    .stat-number { font-size: 20px; font-weight: 800; color: #9333ea; }
    .stat-label { font-size: 11px; color: #6b7280; text-transform: uppercase; margin-top: 2px; }
    .category-title { font-size: 14px; font-weight: 700; color: #374151; margin-bottom: 14px; display: flex; align-items: center; justify-content: center; gap: 6px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 28px; }
    .cat-card { background: #fff5f5; border: 1px solid #fee2e2; border-radius: 10px; padding: 14px; text-align: left; }
    .cat-card.purple { background: #f5f3ff; border-color: #ede9fe; }
    .cat-card h4 { margin: 0 0 4px; font-size: 13px; font-weight: 700; color: #1f2937; }
    .cat-card p { margin: 0; font-size: 11px; color: #6b7280; }
    .btn { display: inline-block; background: linear-gradient(135deg, #a855f7 0%, #ec4899 100%); color: #ffffff !important; text-decoration: none; padding: 13px 32px; border-radius: 8px; font-weight: 700; font-size: 14px; box-shadow: 0 4px 14px rgba(168,85,247,0.35); }
    .footer { background: #f9fafb; border-top: 1px solid #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #9ca3af; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>FindMyAITool</h1>
      <p>Discover the Best AI Tools for Every Need</p>
      <div class="badge">🔥 500+ New Tools Added Monthly</div>
    </div>
    <div class="content">
      <div class="headline">Stop Wasting Time Searching for AI Tools</div>
      <div class="subtext">Access our curated directory of 1,000+ AI tools, agents, and GPTs — all organized by category and use case. Find exactly what you need in seconds.</div>
      <div class="stats-row">
        <div class="stat-item">
          <div class="stat-number">1000+</div>
          <div class="stat-label">AI Tools</div>
        </div>
        <div class="stat-item" style="border-left: 1px solid #e9d5ff; border-right: 1px solid #e9d5ff;">
          <div class="stat-number">50+</div>
          <div class="stat-label">Categories</div>
        </div>
        <div class="stat-item">
          <div class="stat-number">24/7</div>
          <div class="stat-label">Live Updates</div>
        </div>
      </div>
      <div class="category-title">⚡ Popular AI Tool Categories</div>
      <div class="grid">
        <div class="cat-card">
          <h4>🎨 Content Creation</h4>
          <p>Copywriting, video, images</p>
        </div>
        <div class="cat-card purple">
          <h4>📈 Productivity</h4>
          <p>Task automation, notes, bots</p>
        </div>
      </div>
      <a href="#" class="btn">Explore Directory Now</a>
    </div>
    <div class="footer">
      © 2026 FindMyAITool. All rights reserved. • <a href="#" style="color: #9ca3af; text-decoration: underline;">Unsubscribe</a>
    </div>
  </div>
</body>
</html>`,
    plain_text: `FindMyAITool - Discover the Best AI Tools for Every Need\n\nStop Wasting Time Searching for AI Tools. Access our curated directory of 1,000+ AI tools, agents, and GPTs.\n\nExplore Directory: https://example.com`
  },
  {
    id: "tpl-2",
    name: "CallIntel",
    category: "B2B SaaS",
    subject: "Stop Losing Leads to Unanswered Calls - CallIntel",
    description: "Voice AI intelligence and sales automation email",
    html_content: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05); }
    .header { background: #2563eb; padding: 34px 20px; text-align: center; color: #ffffff; }
    .header h1 { margin: 0; font-size: 26px; font-weight: 800; }
    .header p { margin: 6px 0 0; font-size: 12px; opacity: 0.9; letter-spacing: 1.5px; text-transform: uppercase; font-weight: 600; }
    .content { padding: 32px 28px; text-align: center; }
    .headline { font-size: 22px; font-weight: 800; color: #0f172a; margin-bottom: 12px; line-height: 1.3; }
    .subtext { font-size: 14px; color: #64748b; line-height: 1.6; margin-bottom: 24px; }
    .stats-box { display: flex; justify-content: space-around; background: #f0fdf4; border: 1px solid #dcfce7; border-radius: 12px; padding: 18px; margin-bottom: 24px; }
    .stat-val { font-size: 22px; font-weight: 800; color: #16a34a; }
    .stat-sub { font-size: 11px; color: #64748b; text-transform: uppercase; margin-top: 2px; }
    .alert-box { background: #fef2f2; border-left: 4px solid #ef4444; border-radius: 6px; padding: 14px; text-align: left; margin-bottom: 24px; font-size: 13px; color: #991b1b; }
    .btn { display: inline-block; background: #2563eb; color: #ffffff !important; text-decoration: none; padding: 13px 30px; border-radius: 8px; font-weight: 700; font-size: 14px; }
    .footer { background: #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>CallIntel</h1>
      <p>AI Voice Inbound Intelligence</p>
    </div>
    <div class="content">
      <div class="headline">Stop Losing Leads to Unanswered Calls</div>
      <div class="subtext">Let AI voice agents handle your inbound calls 24/7 while your team focuses on closing deals and growing your business.</div>
      <div class="stats-box">
        <div><div class="stat-val">24/7</div><div class="stat-sub">Always Available</div></div>
        <div><div class="stat-val">400+</div><div class="stat-sub">Hours Saved</div></div>
        <div><div class="stat-val">0</div><div class="stat-sub">Missed Calls</div></div>
      </div>
      <div class="alert-box">
        <strong>❌ Are You Struggling With...</strong>
        <div style="margin-top: 6px; font-size: 12px; color: #7f1d1d;">
          • Missed calls leading to lost revenue opportunities<br/>
          • High operational costs for phone support<br/>
          • Inability to scale during peak hours
        </div>
      </div>
      <a href="#" class="btn">Deploy Your First Voice AI Agent</a>
    </div>
    <div class="footer">
      © 2026 CallIntel AI Inc. • <a href="#" style="color: #94a3b8;">Privacy</a> • <a href="#" style="color: #94a3b8;">Unsubscribe</a>
    </div>
  </div>
</body>
</html>`,
    plain_text: `CallIntel - AI Voice Inbound Intelligence\n\nStop Losing Leads to Unanswered Calls. Let AI voice agents handle your calls 24/7.\n\nDeploy now: https://example.com`
  },
  {
    id: "tpl-3",
    name: "RejoiceHub LLP",
    category: "Internal Communication",
    subject: "Introducing AI-Powered Tools to Transform Our Workflow - RejoiceHub LLP",
    description: "Company announcement and internal workflow update",
    html_content: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
    .header { background: #0f2b38; padding: 28px 24px; text-align: center; color: #ffffff; }
    .header h2 { margin: 0; font-size: 22px; font-weight: 700; }
    .header span { display: inline-block; font-size: 10px; background: #134e4a; color: #5eead4; padding: 2px 8px; border-radius: 4px; margin-top: 6px; text-transform: uppercase; font-weight: 600; }
    .content { padding: 28px; text-align: left; }
    .tag { display: inline-block; background: #e0f2fe; color: #0369a1; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 4px; text-transform: uppercase; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 800; color: #0f172a; margin-bottom: 14px; line-height: 1.35; }
    .body-p { font-size: 14px; color: #475569; line-height: 1.6; margin-bottom: 16px; }
    .callout { background: #1e3a5f; color: #ffffff; padding: 18px; border-radius: 8px; margin-bottom: 20px; }
    .callout h4 { margin: 0 0 6px; font-size: 14px; color: #38bdf8; }
    .callout p { margin: 0; font-size: 13px; color: #e2e8f0; line-height: 1.5; }
    .feature-list { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 22px; }
    .feature-item { font-size: 13px; color: #334155; margin-bottom: 8px; }
    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px; text-align: center; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>RejoiceHub LLP</h2>
      <span>Internal Communication</span>
    </div>
    <div class="content">
      <div class="tag">Company Update</div>
      <div class="title">Introducing AI-Powered Tools to Transform Our Workflow</div>
      <div class="body-p">Dear Team,</div>
      <div class="body-p">We are excited to announce the rollout of new AI-powered tools across our organization. This initiative is designed to enhance productivity, streamline operations, and empower each of you to focus on high-impact innovation and growth.</div>
      <div class="callout">
        <h4>🚀 New AI Tools Available</h4>
        <p>Starting March 1, 2026, all employees will have full access to our new enterprise workspace & automation assistants.</p>
      </div>
      <div class="feature-list">
        <div class="feature-item"><strong>01. AI Writing Assistant:</strong> Generate proposals, documentation and reports in seconds.</div>
        <div class="feature-item"><strong>02. Automated Reporting:</strong> Real-time automated data dashboards.</div>
      </div>
    </div>
    <div class="footer">
      RejoiceHub LLP • Confidential & Internal Use Only
    </div>
  </div>
</body>
</html>`,
    plain_text: `RejoiceHub LLP - Internal Communication\n\nIntroducing AI-Powered Tools to Transform Our Workflow.\n\nDear Team, we are rolling out new AI tools across our organization starting March 1, 2026.`
  },
  {
    id: "tpl-4",
    name: "Tech Innovation Summit 2026",
    category: "Events & Webinars",
    subject: "Exclusive Invitation: Tech Innovation Summit 2026",
    description: "Conference and summit event invitation email",
    html_content: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; padding: 0; background-color: #0b0f19; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,0.2); }
    .header { background: linear-gradient(135deg, #1e293b 0%, #0f172a 50%, #312e81 100%); padding: 36px 20px; text-align: center; color: #ffffff; }
    .header .event-tag { display: inline-block; background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.2); padding: 4px 12px; border-radius: 20px; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px; }
    .header h1 { margin: 0 0 10px; font-size: 24px; font-weight: 800; color: #f8fafc; }
    .header p { margin: 0; font-size: 13px; color: #94a3b8; }
    .icons-bar { display: flex; justify-content: center; gap: 14px; margin-top: 20px; }
    .icon-chip { width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 20px; }
    .icon-chip.pink { background: linear-gradient(135deg, #ec4899, #f43f5e); }
    .icon-chip.cyan { background: linear-gradient(135deg, #06b6d4, #3b82f6); }
    .icon-chip.yellow { background: linear-gradient(135deg, #f59e0b, #ef4444); }
    .content { padding: 32px 28px; text-align: center; }
    .agenda-title { font-size: 16px; font-weight: 800; color: #0f172a; margin-bottom: 16px; }
    .agenda-list { text-align: left; background: #f8fafc; border-radius: 12px; padding: 18px; margin-bottom: 24px; }
    .agenda-item { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 12px; font-size: 13px; color: #334155; }
    .btn { display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 8px; font-weight: 700; font-size: 14px; }
    .footer { background: #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="event-tag">Exclusive Invitation</div>
      <h1>Tech Innovation Summit 2026</h1>
      <p>Join industry leaders and innovators for an unforgettable experience</p>
      <div class="icons-bar">
        <div class="icon-chip pink">🗓️</div>
        <div class="icon-chip cyan">⏰</div>
        <div class="icon-chip yellow">💡</div>
      </div>
    </div>
    <div class="content">
      <div class="agenda-title">What to Expect</div>
      <div class="agenda-list">
        <div class="agenda-item">🎤 <strong>Keynote Speakers:</strong> Insights from industry experts and thought leaders.</div>
        <div class="agenda-item">🤝 <strong>Networking Sessions:</strong> Connect with peers and build valuable relationships.</div>
        <div class="agenda-item">🛠️ <strong>Interactive Workshops:</strong> Hands-on sessions to sharpen your technical edge.</div>
      </div>
      <a href="#" class="btn">Reserve Your Spot</a>
    </div>
    <div class="footer">
      Tech Innovation Summit 2026 • San Francisco, CA
    </div>
  </div>
</body>
</html>`,
    plain_text: `Tech Innovation Summit 2026\n\nExclusive Invitation. Join industry leaders and innovators for an unforgettable experience.\n\nReserve your spot: https://example.com`
  },
  {
    id: "tpl-5",
    name: "Welcome Aboard!",
    category: "Onboarding",
    subject: "Welcome Aboard! Here is Your 30% Welcome Gift 🎁",
    description: "New user onboarding and welcome discount code",
    html_content: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    .content { padding: 36px 28px; text-align: center; }
    .badge { display: inline-block; background: #fef2f2; color: #ef4444; font-size: 11px; font-weight: 700; padding: 4px 12px; border-radius: 20px; text-transform: uppercase; margin-bottom: 12px; }
    .title { font-size: 24px; font-weight: 800; color: #0f172a; margin-bottom: 8px; }
    .sub { font-size: 14px; color: #64748b; margin-bottom: 24px; }
    .gift-card { background: linear-gradient(135deg, #7c3aed 0%, #6366f1 100%); border-radius: 14px; padding: 24px; color: #ffffff; margin-bottom: 24px; box-shadow: 0 8px 24px rgba(99,102,241,0.25); }
    .gift-icon { font-size: 32px; margin-bottom: 8px; }
    .gift-title { font-size: 13px; text-transform: uppercase; letter-spacing: 1px; opacity: 0.9; margin-bottom: 12px; font-weight: 600; }
    .coupon-box { background: rgba(255,255,255,0.18); border: 2px dashed rgba(255,255,255,0.4); border-radius: 8px; padding: 10px 18px; display: inline-block; }
    .coupon-code { font-size: 20px; font-weight: 800; letter-spacing: 2px; }
    .discount-tag { font-size: 12px; margin-top: 8px; opacity: 0.95; }
    .features-section { text-align: left; background: #f8fafc; border-radius: 10px; padding: 16px; margin-bottom: 24px; }
    .feature-row { font-size: 13px; color: #334155; margin-bottom: 6px; }
    .btn { display: inline-block; background: #0f172a; color: #ffffff !important; text-decoration: none; padding: 13px 32px; border-radius: 8px; font-weight: 700; font-size: 14px; }
    .footer { background: #f8fafc; border-top: 1px solid #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="content">
      <div class="badge">New Member</div>
      <div class="title">Welcome Aboard! 🎉</div>
      <div class="sub">We're thrilled to have you join our community.</div>
      <div class="gift-card">
        <div class="gift-icon">🎁</div>
        <div class="gift-title">Your Welcome Gift</div>
        <div class="coupon-box">
          <div style="font-size: 10px; opacity: 0.8; margin-bottom: 2px;">YOUR CODE</div>
          <div class="coupon-code">WELCOME30</div>
        </div>
        <div class="discount-tag">30% OFF on your first purchase</div>
      </div>
      <div class="features-section">
        <div style="font-weight: 700; font-size: 13px; color: #1e293b; margin-bottom: 8px;">What You Get as a Member:</div>
        <div class="feature-row">✨ Exclusive access to member-only tools</div>
        <div class="feature-row">⚡ Priority 24/7 customer support</div>
        <div class="feature-row">🚀 Weekly insights and market alpha</div>
      </div>
      <a href="#" class="btn">Start Exploring Now</a>
    </div>
    <div class="footer">
      © 2026 Lunar Wolf Community. All rights reserved.
    </div>
  </div>
</body>
</html>`,
    plain_text: `Welcome Aboard! 🎉\n\nUse code WELCOME30 for 30% OFF on your first purchase.\n\nStart now: https://example.com`
  },
  {
    id: "tpl-6",
    name: "MEGA SALE!",
    category: "Promotional",
    subject: "MEGA SALE! Up to 50% OFF - Limited Time Offer",
    description: "Seasonal promotional discount email",
    html_content: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 18px rgba(0,0,0,0.06); }
    .content { padding: 32px 24px; text-align: center; }
    .brand { font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: #64748b; font-weight: 700; margin-bottom: 16px; }
    .banner { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #d946ef 100%); border-radius: 12px; padding: 28px 20px; color: #ffffff; margin-bottom: 24px; }
    .banner h1 { margin: 0 0 6px; font-size: 28px; font-weight: 900; letter-spacing: 1px; }
    .banner p { margin: 0; font-size: 14px; opacity: 0.95; font-weight: 600; }
    .desc { font-size: 14px; color: #475569; line-height: 1.6; margin-bottom: 24px; }
    .perks { display: flex; justify-content: space-around; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #f1f5f9; padding: 14px 0; margin-bottom: 24px; }
    .perk-item { font-size: 12px; color: #64748b; }
    .perk-item strong { display: block; color: #0f172a; font-size: 13px; }
    .btn { display: inline-block; background: #6366f1; color: #ffffff !important; text-decoration: none; padding: 13px 34px; border-radius: 8px; font-weight: 700; font-size: 14px; }
    .footer { background: #f8fafc; padding: 18px; text-align: center; font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="content">
      <div class="brand">YOUR BRAND</div>
      <div class="banner">
        <h1>MEGA SALE!</h1>
        <p>Up to 50% Off — Limited Time Offer</p>
      </div>
      <div style="font-weight: 700; font-size: 15px; color: #0f172a; margin-bottom: 8px;">Exclusive Deals Just for You!</div>
      <div class="desc">Don't miss out on our biggest sale of the season. Get amazing discounts on all your favorite products before stocks run out.</div>
      <div class="perks">
        <div class="perk-item">
          <strong>Free Shipping</strong>
          On orders over $50
        </div>
        <div class="perk-item">
          <strong>24/7 Support</strong>
          We're here to help
        </div>
      </div>
      <a href="#" class="btn">Shop Now</a>
    </div>
    <div class="footer">
      © 2026 Your Company. All rights reserved.
    </div>
  </div>
</body>
</html>`,
    plain_text: `MEGA SALE! Up to 50% OFF.\n\nDon't miss out on our biggest sale of the season.\n\nShop Now: https://example.com`
  },
  {
    id: "tpl-7",
    name: "Welcome!",
    category: "Simple Welcome",
    subject: "Welcome to our platform!",
    description: "Clean minimalist green welcome message",
    html_content: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.05); }
    .header { background: #16a34a; padding: 16px; text-align: center; color: #ffffff; font-size: 18px; font-weight: 700; }
    .content { padding: 32px 28px; text-align: left; }
    .greeting { font-size: 15px; font-weight: 700; color: #1e293b; margin-bottom: 12px; }
    .text { font-size: 14px; color: #475569; line-height: 1.6; margin-bottom: 24px; }
    .btn { display: inline-block; background: #16a34a; color: #ffffff !important; text-decoration: none; padding: 10px 22px; border-radius: 6px; font-weight: 700; font-size: 13px; }
    .footer { background: #f8fafc; border-top: 1px solid #f1f5f9; padding: 16px; text-align: center; font-size: 11px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      Welcome!
    </div>
    <div class="content">
      <div class="greeting">Hello there,</div>
      <div class="text">Thank you for joining us! We're excited to have you on board. Click the button below to get started with your account.</div>
      <a href="#" class="btn">Get Started</a>
    </div>
    <div class="footer">
      © 2026 Your Company. All rights reserved.
    </div>
  </div>
</body>
</html>`,
    plain_text: `Welcome! Hello there, thank you for joining us! Click to get started: https://example.com`
  }
];
