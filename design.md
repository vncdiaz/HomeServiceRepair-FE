# Home Service Repair Frontend Design

## Product Purpose

Home Service Repair is a role-based web app for booking and managing phone repair services at a customer's location. The frontend supports customer, admin, and technician workflows from login through dashboard actions.

## User Roles

- Customer: registers, logs in, books repairs, views booking status, manages payments, leaves feedback, and views profile details.
- Admin: reviews repair requests, assigns technicians, manages technician records, tracks payments, and reviews reports.
- Technician: views assigned jobs, customer details, navigation, repair reports, and job status.

## Navigation Model

The app uses a dashboard layout after login:

- A fixed sidebar contains the role identity, module navigation, and logout action.
- The main content area renders the active module.
- Customer, admin, and technician dashboards share a similar layout pattern while exposing different modules.

## Customer Dashboard Identity

The customer dashboard sidebar should personalize the logged-in session:

- The logo shows initials from the customer's name, such as `AL` for `Ada Lovelace`.
- The label beside the logo shows the logged-in customer's full name.
- If the customer name is unavailable, the app falls back to the customer email, then `Customer`.

## Visual Style

- The interface uses a clean dashboard style with a dark sidebar and light main workspace.
- Primary actions use the app's blue accent color.
- Cards are used for grouped dashboard content, forms, tables, and status summaries.
- Form-heavy workflows prioritize clear labels, required fields, and visible action buttons.

## Core Customer Flow

1. Customer creates an account or logs in.
2. Customer lands on the dashboard.
3. Customer books a repair by entering device details, issue details, preferred schedule, full address, and Google Maps pinned location.
4. Customer reviews bookings in My Bookings.
5. Customer can view, edit, or delete booking details.

## Testing Expectations

Frontend rendering tests should confirm:

- Public landing and login pages render correctly.
- Role-specific dashboards render after valid sessions.
- Customer dashboard displays the logged-in customer's name and initials.
- Booking forms include required fields and location controls.
- Admin and technician modules remain accessible through their dashboards.
