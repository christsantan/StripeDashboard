# Stripe Dashboard Design Guidelines

## Design Approach
**System-Based with Stripe Reference**: Use Material Design principles as the foundation while drawing heavy inspiration from Stripe's dashboard aesthetics - clean data presentation, generous whitespace, and professional sophistication.

## Layout System
**Spacing Units**: Use Tailwind units of 3, 4, 6, and 8 consistently (p-4, gap-6, mb-8, etc.)
- Page padding: p-6 to p-8
- Section spacing: space-y-6
- Card padding: p-6
- Component gaps: gap-4

**Container Strategy**:
- Main content: max-w-7xl mx-auto
- Data tables: Full width within container
- Metric cards: Grid system with responsive columns
- Detail panels: max-w-4xl for focused content

**Grid Layouts**:
- Dashboard metrics: grid-cols-1 md:grid-cols-2 lg:grid-cols-4
- Product cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Two-column details: grid-cols-1 lg:grid-cols-3 (2/3 main + 1/3 sidebar)

## Typography Hierarchy
**Font Family**: Inter via Google Fonts CDN (primary), system-ui fallback

**Scale**:
- Page titles: text-3xl font-semibold
- Section headers: text-xl font-semibold
- Card titles: text-lg font-medium
- Table headers: text-sm font-medium uppercase tracking-wide
- Body text: text-base
- Supporting text: text-sm
- Metadata: text-xs

## Core Components

### Navigation
**Sidebar Navigation** (Fixed left, ~240px width):
- Dashboard icon + "Overview"
- Payments icon + "Payments"
- Charges icon + "Charges"  
- Products icon + "Products"
- Customers icon + "Customers"
- Each item: px-4 py-3, hover state, active indicator with left border accent
- Logo/brand at top: p-6

**Top Bar** (Fixed, height ~60px):
- Search bar (left-aligned, expandable width)
- API mode indicator badge (Test/Live)
- User profile dropdown (right-aligned)

### Dashboard Overview
**Metric Cards** (4-column grid):
- Large number display (text-3xl font-bold)
- Label below (text-sm)
- Percentage change indicator with up/down icon
- Subtle card elevation with rounded-lg borders
- Equal height cards: min-h-32

**Quick Stats Section**:
- Recent payments table (5-7 rows, condensed view)
- "View all" link aligned right
- Activity graph/chart placeholder

### Data Tables
**Standard Table Pattern**:
- Sticky header: position-sticky top-0
- Zebra striping on rows
- Row hover state with subtle elevation
- Column widths: ID (15%), Amount (15%), Status (12%), Customer (25%), Date (18%), Actions (15%)
- Pagination footer: Showing X-Y of Z, Previous/Next buttons
- Per-page selector: 10, 25, 50, 100

**Status Badges**:
- Rounded-full pills: px-3 py-1 text-xs font-medium
- Success, pending, failed, refunded states
- Icon + text combination

### Filters & Search
**Filter Bar** (Top of tables):
- Date range picker (flex items)
- Status dropdown
- Amount range inputs
- Search input with icon
- "Clear filters" text button
- All aligned horizontally with gap-4

### Product Cards
**Card Structure**:
- Product image placeholder (aspect-square, rounded-t-lg)
- Content area: p-4
- Product name: text-lg font-medium
- Description: text-sm, line-clamp-2
- Price display: text-xl font-semibold
- Active/Inactive badge
- "View details" button: w-full mt-4

### Detail Views
**Split Layout**:
- Main content area (2/3): Transaction details, timeline, related items
- Sidebar (1/3): Summary card with key info, quick actions panel
- Timeline component for payment events: vertical line, dots, timestamps

**Detail Cards**:
- Labeled fields in 2-column grid
- Key-value pairs: label (text-sm), value (text-base font-medium)
- Dividers between sections: border-t my-6

### Forms & Inputs
**Standard Input**:
- Height: h-10
- Padding: px-4
- Border radius: rounded-md
- Labels above inputs: text-sm font-medium mb-2
- Helper text below: text-xs

**Buttons**:
- Primary: px-6 py-2.5 rounded-md font-medium
- Secondary: Similar sizing, outlined variant
- Icon buttons: h-10 w-10 rounded-md for actions

## Icons
**Heroicons** via CDN (outline for navigation, solid for status indicators)
- Payment: CreditCardIcon
- Products: CubeIcon
- Customers: UsersIcon
- Search: MagnifyingGlassIcon
- Filter: FunnelIcon
- Status indicators: CheckCircleIcon, XCircleIcon, ClockIcon

## Responsive Behavior
**Breakpoints**:
- Mobile (<768px): Single column, collapsible sidebar as drawer, stacked metrics
- Tablet (768px-1024px): 2-column metrics, sidebar visible
- Desktop (>1024px): Full layout with 4-column metrics

**Mobile Adaptations**:
- Tables scroll horizontally or convert to card view
- Hide less critical columns
- Stack filter controls vertically
- Hamburger menu for navigation

## Images
No hero images required - this is a data-focused dashboard application. All visuals are UI elements, charts, and product thumbnails.