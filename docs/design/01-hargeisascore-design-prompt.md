# HargeisaScore — Google AI Studio UI/UX Design Prompt

## Role and objective
Act as a senior product designer, UI/UX specialist, and frontend prototyping expert. Use the attached original League Management System specification as the functional reference, but treat the corrections in this prompt as the latest approved requirements.

Design a professional, modern, responsive football league platform named **HargeisaScore**.

Create exactly three distinct experiences:
1. **System Admin Dashboard**
2. **League Manager Dashboard**
3. **Public Viewer Website**

These experiences share one visual identity but have separate navigation, permissions, and user journeys. Focus on UI/UX, information architecture, responsive layouts, reusable components, and realistic interaction states. This task is for frontend design and prototyping, not full backend implementation.

---

# 1. Mandatory corrections to the existing design

Apply every correction throughout the entire interface.

### 1.1 Change the system name to HargeisaScore
- Replace all former names, including Ramadan Cup League Management System and RCLMS, with **HargeisaScore**.
- Use HargeisaScore in branding, page titles, headers, login screens, navigation, and interface text.
- Do not leave the old name in logos, footers, browser titles, or sample content.

### 1.2 Remove UniStyle wording from the public website
- Remove all visible **UniStyle** system-design wording, labels, descriptions, branding, and placeholder text from the Public Viewer Website.
- The public-facing product must identify itself as HargeisaScore only.
- Do not replace UniStyle with another unrelated design-system label.

### 1.3 Make the entire system responsive — mobile-first for public users
Most spectators are expected to use phones. Design the public website mobile-first, then adapt it for tablets, laptops, and desktop computers.
- Support smartphones, tablets, laptops, and desktop screens.
- Use readable typography, comfortable touch targets, appropriately sized buttons, and clear spacing.
- Make fixtures, results, standings, teams, and announcements easy to read on phones.
- Use mobile-friendly cards or responsive/scrollable tables for wide data.
- Provide a clear mobile navigation menu.
- Avoid tiny text, crowded controls, clipped content, and horizontal page overflow.
- Admin dashboards must also adapt to tablet and mobile screens.

### 1.4 Keep administrative dashboards out of public navigation
The Public Viewer Website must not display links or navigation options to:
- System Admin Dashboard
- League Manager Dashboard

Do not show dashboard links, admin sidebars, staff portal links, or management menus to public visitors.

**Login requirement:** The public website must have one clearly labeled **Login** option in its header or mobile navigation. This opens a dedicated secure staff login page; it must not expose the dashboards themselves. After successful authentication:
- System Admin users go to the System Admin Dashboard.
- League Managers go to their assigned League Manager Dashboard.
- Unauthorized visitors cannot access either dashboard, including by entering a dashboard URL directly.

Do not show separate public links named “System Admin Dashboard” or “League Manager Dashboard.”

### 1.5 System Admin registers League Managers
The System Admin must have a dedicated League Manager account-management feature and be able to:
- Register a new League Manager.
- Enter the manager's required account details.
- Assign the manager to a competition and/or district.
- Create or set login credentials through a secure account-creation workflow.
- Provide login access through an appropriate secure process.
- Edit manager details and assignments.
- Activate, suspend, or deactivate accounts.
- Initiate password resets and view account status.

League Managers sign in using accounts created by the System Admin and can access only their assigned competitions and permitted functions. Do not provide public self-registration for staff accounts. Never display stored passwords in account lists.

### 1.6 Remove Stadiums from public navigation
- Remove **Stadiums** from the Public Viewer navigation.
- Do not create a public Stadiums page or stadium directory.
- Stadium names may still appear as venue information on fixture and match pages where spectators need them.
- Stadium management remains available inside authorized administrative dashboards.

### 1.7 Remove the green Staff Portal button
- Remove the green **Staff Portal** button from the Public Viewer Website.
- Do not recreate it under another label.
- Use only the single **Login** option described above for authorized staff.
- Login should be visible but should not dominate the public football experience.

---

# 2. Product context and business rules

HargeisaScore manages football competitions across districts and stadiums. It centralizes competition administration, team registration, coach records, fixtures, scheduling, match results, standings, goal statistics, disciplinary records, reports, and public announcements.

The three audiences are:
- System Admins: platform-wide administration.
- League Managers: day-to-day management of assigned competitions.
- Public viewers: spectators, supporters, coaches, and visitors.

## Non-negotiable business rules
- Register teams and record each team's **total number of players**.
- Do not create individual player registration forms, profiles, or accounts.
- Do not request player photos, dates of birth, positions, or jersey numbers during team registration.
- Player names are entered manually only when recording goals or disciplinary incidents.
- Coaches are records managed by League Managers; coaches have no login credentials and no dashboard.
- Coaches use the same public website as spectators.
- Only System Admins and League Managers can sign in.
- System Admins register League Manager accounts.
- Public visitors do not need an account to view public information.
- Public visitors must not see private administrative controls or dashboard navigation.
- A team cannot have two matches at the same time.
- A stadium cannot host two overlapping matches.
- Conflicting fixtures must not be saved; show clear validation and a way to choose another time or venue.
- Fixture changes must be reflected on the public website.
- Confirmed match results update league standings.
- Public pages must not expose private administrative data.
- Stadium names may appear as match venue details, but there must be no public Stadiums menu or directory.

---

# 3. Visual identity and shared design system

Create a professional football/sports platform—not a generic academic CRUD template.

Use:
- Deep green as the primary brand color.
- White and light neutral backgrounds.
- Dark navy for strong text and structural elements.
- Subtle borders, restrained shadows, consistent spacing, and clear typography.
- Modern football-inspired visual elements.
- A consistent icon set and reusable UI components.

Avoid excessive gradients, clutter, unrelated branding, oversized decoration, and inconsistent controls.

Build reusable components for buttons, forms, search/filter bars, summary cards, data tables, status chips, team logos, match cards, fixture lists, calendars, announcement cards, charts, dialogs, dropdowns, and loading/empty/success/error states.

Keep the visual language consistent while tailoring navigation and page structure to each role.

---

# 4. Experience One — System Admin Dashboard

## Purpose
The System Admin manages the whole HargeisaScore platform, staff accounts, competitions, districts, stadiums, permissions, and system-wide activity. This dashboard is available only after successful authentication.

## Sidebar navigation
- Overview
- League Managers
- Competitions
- Districts
- Stadiums
- System Reports
- User & Role Management
- Activity Logs
- System Settings

## Overview
Show summary cards for total competitions, districts, registered teams, stadiums, League Managers, scheduled matches, completed matches, and upcoming matches.

Include competition activity by district, recent system activity, recently registered teams, competition summaries, stadium summaries, and system-wide trends.

## League Manager account management — critical
Create a complete management screen.

**List view:** full name, username/email, assigned competition, assigned district, account status, registration date, and actions. Include search, filters, pagination, and a clear **Register League Manager** action.

**Registration form:** full name, username/email, phone number if required, assigned competition, assigned district, account status, and a secure initial-password/account-setup workflow. Include validation and password confirmation if an initial password is entered.

**Actions:** create account, edit details, update assignments, activate/suspend account, initiate password reset, and view account status. Show a success confirmation after account creation. Never show passwords after creation.

## Other management screens
- **Competitions:** create/edit competitions, assign districts and League Managers, view participating teams and status.
- **Districts:** add/edit districts and view associated competitions and teams.
- **Stadiums:** register/edit stadiums, assign stadium administrators where applicable, view details/status and usage. This is admin-only, not a public page.
- **Reports and activity logs:** filter by competition, district, date, and status; show actor, action, affected record, and timestamp; provide suitable export actions.

---

# 5. Experience Two — League Manager Dashboard

## Purpose
The League Manager runs day-to-day activities for competitions assigned by the System Admin and signs in using the account created by the System Admin.

## Sidebar navigation
- Overview
- Teams
- Coaches
- Fixtures & Scheduling
- Matches & Results
- Disciplinary Records
- League Standings
- Stadiums
- Announcements
- Reports

If a manager has multiple assigned competitions, provide a competition selector and clearly show the active competition.

## Overview dashboard
Summary cards:
- Total registered teams
- Total registered players (sum of team totals)
- Total participating coaches
- Total scheduled matches
- Completed matches
- Upcoming matches
- Postponed matches
- Total yellow cards
- Total red cards

Also show upcoming matches, recent results, team registrations awaiting review, recent announcements, league statistics, match-statistics charts, and quick actions for Register Team, Create Fixture, Record Result, and Publish Announcement.

## Team registration
Fields:
- Team name
- Optional team logo
- District
- Head coach full name
- Head coach phone number
- Optional assistant coach name
- Total number of registered players
- Registration date
- Team status: Pending, Approved, Rejected

Provide team list, search, district/status filters, add/edit, approve/reject, and team details. Do not add individual player registration fields.

## Coach management
Manage coach full name, phone number, optional email, and assigned team. Provide add/edit/list screens. Clearly state that coach records do not have login accounts.

## Fixture management and scheduling
Provide calendar and table views. Support:
- Manual fixture creation and automatic fixture generation.
- Round-robin, knockout, and group-stage-then-knockout formats.
- Competition round, home team, away team, match date, kickoff time, and stadium.
- Reschedule, postpone, and cancel actions.

Statuses: Scheduled, Upcoming, Live, Completed, Postponed, Cancelled.

Validation must identify team schedule conflicts and overlapping stadium bookings, prevent saving conflicts, explain the issue, and let the manager choose another time or stadium.

## Match management and results
Show home/away teams, stadium, date, kickoff, competition round, optional referee, and match status.

Result-entry fields:
- Home score
- Away score
- Manually entered goal-scorer names
- Goal-scoring minutes
- Match notes
- Final result confirmation

After confirmation, indicate that standings are recalculated.

## Disciplinary records
Record manually entered player name, optional jersey number, team, match, card type, minute, optional reason, and date. Card types are Yellow and Red. Include search, team/player filters, summary cards, reports, and suspension-rule configuration.

## League standings
Use this structure:

| Position | Team | P | W | D | L | GF | GA | GD | Pts |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|

Scoring: win = 3 points, draw = 1 point, loss = 0 points.

Ranking order:
1. Total points
2. Goal difference
3. Goals scored

## Announcements
Allow publication of competition openings, registration deadlines, regulations, matchday announcements, important decisions, emergency information, fixture changes, stadium changes, kickoff-time changes, and postponements. Published announcements are public.

## Reports
Include team registrations, total players per team, coach information, fixtures, results, standings, top scorers, yellow/red cards, stadium utilization, and competition statistics. Provide PDF and Excel export actions.

---

# 6. Experience Three — Public Viewer Website

## Purpose
This is the main experience for spectators, supporters, coaches, and visitors. It must be welcoming, fast, mobile-first, and focused on football information.

## Public navigation — exact items
- Home
- Teams
- Fixtures
- Results
- Standings
- Statistics
- Announcements
- **Login** (single staff login entry)

Do not include:
- System Admin Dashboard link
- League Manager Dashboard link
- Staff Portal button
- Stadiums menu item or public Stadiums directory
- UniStyle wording or branding

The Login option opens the secure staff login page. It does not expose dashboards or private information.

## Homepage
Include:
1. HargeisaScore identity and competition name.
2. Football-focused hero section.
3. Participating teams.
4. Upcoming matches.
5. Recent match results.
6. Current standings preview.
7. Top scorers.
8. Yellow and red card statistics.
9. Latest announcements.

Match cards show home/away teams and logos, date, kickoff time, venue name where relevant, competition round, and status. A stadium name may be shown as match venue information, but do not create a public stadium directory.

## Public pages
- **Teams:** team name/logo, district, coach details where approved for public display, total players, and relevant team information.
- **Fixtures:** upcoming fixtures, teams, date, kickoff, venue, round, status, and useful filters.
- **Results:** recent/historical results, scores, match details, and goal scorers/minutes when available.
- **Standings:** complete table with position, team, P, W, D, L, GF, GA, GD, and Pts.
- **Statistics:** top scorers, team performance, yellow-card statistics, and red-card statistics.
- **Announcements:** title, category, publication date, and content. Make fixture changes, postponements, cancellations, and important notices easy to identify.

---

# 7. Staff login experience and access flow

Design a dedicated HargeisaScore login page for System Admins and League Managers.

Include:
- Username/email field
- Password field
- Show/hide password control
- Forgot Password link
- Clear validation and error states
- Responsive phone, tablet, and desktop layouts

Authentication journey:
1. Visitor opens the public HargeisaScore website.
2. Visitor can browse public football information without signing in.
3. Authorized staff member selects Login.
4. Staff member enters assigned credentials.
5. The system verifies the account and role.
6. System Admin is directed to the System Admin Dashboard.
7. League Manager is directed to their assigned League Manager Dashboard.
8. Unauthorized visitors remain on the public website.

No public staff self-registration. No dashboard links before authentication. Direct dashboard URLs must be protected by authentication and role permissions.

---

# 8. Responsive requirements

Responsive design is mandatory.

**Phones:** clear compact header, mobile menu, readable text, large touch targets, match cards, mobile-friendly standings, simple filters, no page overflow.

**Tablets:** efficient use of screen space, readable tables/forms, adaptive navigation, balanced card layouts.

**Laptops/desktops:** well-proportioned content, efficient admin navigation, multi-column dashboard layouts where useful, consistent hierarchy.

Design and demonstrate the public website mobile-first. Show responsive behavior at phone, tablet, and desktop sizes for all three experiences. Do not design desktop-only screens and assume they will automatically work on phones.

---

# 9. Technical context

The original specification identifies:
- Frontend: Next.js
- Programming language: JavaScript
- Backend/database: Supabase
- Icons: Font Awesome
- Charts: Chart.js
- Dynamic operations: AJAX

For this task, focus on frontend design and prototyping with a structure suitable for later Supabase integration. The source document also contains older PHP folder-structure references; follow the stated Next.js + JavaScript + Supabase direction rather than reproducing the legacy PHP structure.

Do not invent backend behavior beyond the source specification and this prompt.

---

# 10. Expected deliverables

Create three complete, consistent, but functionally distinct experiences:

**A. System Admin Dashboard**
- Overview
- League Manager registration/account management
- Competition management
- District management
- Stadium management
- Reports
- Activity logs
- User/role management
- Settings

**B. League Manager Dashboard**
- Overview
- Teams
- Coaches
- Fixtures/scheduling
- Match results
- Disciplinary records
- Standings
- Stadium management
- Announcements
- Reports

**C. Public Viewer Website**
- Homepage
- Teams
- Fixtures
- Results
- Standings
- Statistics
- Announcements
- Single staff Login entry

Do not include a public Stadiums page, Staff Portal button, or administrative dashboard links on the public website.

For each experience, provide complete desktop layouts, phone and tablet responsive layouts, realistic navigation, consistent components, and important interaction states.

---

# 11. Final acceptance checklist

Before presenting the design, verify:
- [ ] The official name is HargeisaScore everywhere.
- [ ] Former product names and RCLMS branding are removed.
- [ ] UniStyle wording/branding is removed from the public website.
- [ ] There are exactly three experiences: System Admin, League Manager, Public Viewer.
- [ ] Public navigation does not expose admin dashboard links.
- [ ] Public website has one Login option for authorized staff.
- [ ] Green Staff Portal button is removed.
- [ ] Public Stadiums menu and page are removed.
- [ ] Stadium names can still appear as match venue details.
- [ ] System Admin can register League Managers and create/set their login access securely.
- [ ] League Managers access only their assigned areas.
- [ ] No public staff self-registration exists.
- [ ] Coaches have no login or dashboard and use the public website.
- [ ] Team registration stores total player count only.
- [ ] No individual player registration forms, profiles, or accounts exist.
- [ ] Goal scorers and disciplinary names can be entered manually.
- [ ] Fixture screens detect team and stadium scheduling conflicts.
- [ ] Conflicting fixtures cannot be saved.
- [ ] Public fixtures reflect schedule changes.
- [ ] Confirmed results update standings.
- [ ] Public website is designed mobile-first.
- [ ] All experiences support phones, tablets, laptops, and desktops.
- [ ] Green, white, and dark navy styling is consistent.

## Final instruction
Use the original project specification as the functional reference, but treat every correction in this prompt as the latest and highest-priority requirement wherever it changes the earlier document. Do not silently ignore or reverse any correction.

Begin by creating the HargeisaScore design system and the three responsive experience layouts. Then develop the key screens and interaction states. Deliver a coherent professional product, not disconnected sample screens.
