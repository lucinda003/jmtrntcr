# JMT Car Rental Booking & Trip Monitoring System

## Project Documentation and Development Plan

**Project type:** Web application\
**Business:** JMT Car Rental\
**Initial deployment:** Local computer / local network\
**Fleet:** Multiple vehicles, designed to scale\
**Frontend:** React + Vite\
**Backend:** PHP Laravel REST API\
**Database:** PostgreSQL

------------------------------------------------------------------------

## 1. Project Overview

The JMT Car Rental Booking & Trip Monitoring System will replace or
supplement the handwritten booking calendar. It will manage
reservations, vehicle availability, trip pickup and return records, and
payment tracking.

The system will be developed incrementally: first the local development
environment, then the database and API, followed by the React interface,
testing, and local-network deployment.

## 2. Goals

-   Manage bookings in a calendar and searchable list.
-   Store customer and vehicle records.
-   Track scheduled and actual pickup/return times separately.
-   Prevent overlapping active bookings for the same vehicle.
-   Record payments, balances, and additional charges.
-   Track trip status and late returns.
-   Provide a responsive interface for desktop and mobile browsers.
-   Support multiple vehicles and future growth.

## 3. Technology Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Purpose
  ----------------------- ----------------------- -----------------------
  Frontend                React                   User interface and
                                                  reusable components

  Frontend tooling        Vite, Node.js, npm      Local development
                                                  server and asset
                                                  tooling

  Backend                 PHP + Laravel           REST API, validation,
                                                  business rules,
                                                  authentication

  Database                PostgreSQL              Persistent business
                                                  records

  Database access         Laravel Eloquent ORM    Models, relationships,
                                                  queries

  API communication       HTTP/JSON               React communicates with
                                                  Laravel

  Version control         Git                     Track source changes

  Initial hosting         Local computer / local  Development and initial
                          network                 internal use
  -----------------------------------------------------------------------

**Architecture decision:** React will not connect directly to
PostgreSQL. React sends requests to the Laravel API; Laravel validates
the request and accesses the database.

## 4. High-Level Architecture

``` text
React + Vite frontend
        |
        | HTTP requests / JSON
        v
Laravel REST API
        |
        | Eloquent ORM / SQL
        v
PostgreSQL database
```

Typical local development URLs:

-   React/Vite: `http://localhost:5173`
-   Laravel API: `http://127.0.0.1:8000/api`
-   PostgreSQL: `127.0.0.1:5432`

These are example development addresses; the actual ports can differ
based on local configuration.

## 5. Core Features

### 5.1 Dashboard

-   Today's pickups and returns
-   Ongoing trips
-   Upcoming bookings
-   Vehicles currently unavailable
-   Payment/balance summary

### 5.2 Booking Management

-   Create, view, edit, search, and cancel bookings
-   Assign a customer and vehicle
-   Store destination and rental details
-   Record scheduled pickup and return date/time
-   Store rental fee, discount or extra charges when applicable
-   Show booking status

### 5.3 Vehicle/Fleet Management

-   Vehicle name/model
-   Plate number
-   Status (available, maintenance, inactive)
-   Optional notes and odometer details
-   Ability to add more vehicles later

### 5.4 Customer Management

-   Customer name
-   Contact number
-   Optional email and notes
-   Booking history

### 5.5 Trip Monitoring

-   Scheduled pickup and return
-   Actual pickup and return
-   Odometer reading at pickup and return, if required
-   Vehicle condition notes, if required
-   Trip status: scheduled, ongoing, returned, or cancelled
-   Flag overdue returns for review

### 5.6 Payment Tracking

-   Rental amount
-   Payments received
-   Payment date and method
-   Additional charges/refunds when applicable
-   Remaining balance
-   Payment history

### 5.7 Reports

-   Daily/monthly bookings
-   Vehicle utilization
-   Payments received
-   Outstanding balances
-   Revenue summaries

## 6. Business Rules

1.  An active booking must not overlap another active booking for the
    same vehicle.
2.  Cancelled bookings do not block vehicle availability.
3.  Scheduled pickup/return and actual pickup/return must be stored
    separately.
4.  A down payment does not automatically mean the booking is fully
    paid.
5.  A booking past its scheduled return time should be flagged for
    review; it must not be marked returned automatically.
6.  Payment totals and balances should be calculated consistently from
    recorded transactions.
7.  Server-side validation is required even when the React form
    validates input.
8.  Availability must be checked on the backend. A calendar display
    alone is not sufficient.
9.  For reliable double-booking prevention, use database-level
    constraints or transaction/locking strategies appropriate to the
    selected booking design.
10. Use authentication and role-based permissions before exposing
    business records to multiple users.

## 7. Proposed Database Tables

  -----------------------------------------------------------------------
  Table                               Purpose
  ----------------------------------- -----------------------------------
  `users`                             User accounts and access control

  `vehicles`                          Vehicle records and
                                      availability/maintenance status

  `customers`                         Customer contact details

  `bookings`                          Reservation dates, destination,
                                      vehicle/customer links, price and
                                      status

  `trips`                             Actual pickup/return, odometer and
                                      condition details

  `payments`                          Payments received and related
                                      financial transactions
  -----------------------------------------------------------------------

### Suggested relationships

-   A customer can have many bookings.
-   A vehicle can have many bookings over time.
-   A booking belongs to one customer and one vehicle.
-   A booking may have a trip record, depending on the final workflow.
-   A booking can have many payment records.
-   Each payment belongs to one booking.

Keep `bookings` and `trips` separate so planned reservations and actual
vehicle usage are distinguishable.

## 8. Project Structure

Recommended end state:

``` text
jmt-car-rental/
├── backend/                    # Laravel application
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   ├── Requests/
│   │   │   └── Resources/
│   │   └── Models/
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/
│   ├── routes/
│   │   └── api.php
│   ├── tests/
│   └── .env
│
├── frontend/                   # React + Vite
│   ├── src/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

**Important:** If Laravel has already been created in the root
`jmt-car-rental/` folder, do not move it or create another Laravel
project yet. Set up `frontend/` inside the current project first. The
folder structure can be reorganized later if desired.

## 9. Development Roadmap

### Phase 1 --- Environment and project setup

-   Verify PHP, Composer, Node.js, npm, and PostgreSQL.
-   Create or verify the Laravel project.
-   Create the PostgreSQL database and application user.
-   Configure Laravel's `.env`.
-   Create the React/Vite frontend.

### Phase 2 --- Database and models

-   Design migrations.
-   Create Vehicle, Customer, Booking, Trip, and Payment models.
-   Define Eloquent relationships.
-   Add indexes and appropriate database constraints.
-   Add seed data for development only.

### Phase 3 --- REST API

-   Configure API routes.
-   Build CRUD endpoints for vehicles and customers.
-   Build booking endpoints.
-   Add server-side validation.
-   Implement vehicle availability checks.
-   Add consistent JSON responses and error handling.

### Phase 4 --- React UI

-   Create the app layout and navigation.
-   Build dashboard.
-   Build vehicle and customer pages.
-   Build booking form and booking list.
-   Connect React to the API using `fetch` or Axios.
-   Add loading, empty, validation, and error states.

### Phase 5 --- Calendar and trip monitoring

-   Add monthly/weekly/daily booking calendar.
-   Show bookings by vehicle and date.
-   Record actual pickup and return.
-   Flag late returns.
-   Protect against overlapping bookings.

### Phase 6 --- Payments and reports

-   Record payments and additional charges.
-   Calculate outstanding balances.
-   Add daily/monthly summaries.
-   Test calculations against real business examples.

### Phase 7 --- Security, testing, and local-network use

-   Add authentication and role permissions.
-   Test booking conflicts and payment calculations.
-   Back up the database.
-   Configure the application for access from approved devices on the
    local network.
-   Keep credentials and `.env` out of source control.
-   Document restore procedures before relying on the system for daily
    business.

## 10. Environment Setup

### 10.1 Check required tools

Run these commands in a terminal:

``` bash
php -v
composer --version
node -v
npm -v
psql --version
```

Install any missing tools and confirm that PHP has PostgreSQL support
(`pdo_pgsql`).

Use the official Laravel installation documentation to confirm the PHP
version and dependencies required by the Laravel version installed.

### 10.2 Create the Laravel project (only if not already created)

``` bash
composer create-project laravel/laravel jmt-car-rental
cd jmt-car-rental
php artisan --version
```

If the Laravel project already exists, use its current directory rather
than creating a duplicate project.

### 10.3 Create the PostgreSQL database and user

Run these statements in `psql` or a PostgreSQL administration tool,
adjusting credentials as appropriate:

``` sql
CREATE USER jmt_app WITH PASSWORD 'REPLACE_WITH_A_STRONG_PASSWORD';
CREATE DATABASE jmt_car_rental OWNER jmt_app;
```

Do not use the placeholder password in a real environment.

### 10.4 Configure Laravel `.env`

Update the database settings in the existing `.env` file:

``` dotenv
APP_NAME="JMT Car Rental"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=jmt_car_rental
DB_USERNAME=jmt_app
DB_PASSWORD="REPLACE_WITH_A_STRONG_PASSWORD"
```

Keep other existing environment variables. Do not commit `.env` or
disclose its credentials.

Clear cached configuration and run existing migrations:

``` bash
php artisan config:clear
php artisan migrate
```

If `could not find driver` appears, enable the `pdo_pgsql` PHP extension
for the PHP installation used by the terminal/server. If the connection
is refused, check that PostgreSQL is running and that the host and port
are correct.

### 10.5 Create the React frontend

From the current Laravel project root, run:

``` bash
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, commonly `http://localhost:5173`. If
the default React/Vite page appears, the frontend is running.

If Vite asks questions, review the prompt before confirming. Avoid
`--force` as a way to bypass dependency errors.

### 10.6 Suggested local development terminals

Use separate terminals:

**Terminal A --- Laravel API** (run from the Laravel project directory):

``` bash
php artisan serve
```

**Terminal B --- React frontend** (run from the `frontend/` directory):

``` bash
npm run dev
```

The frontend and backend may need CORS configuration or a Vite
development proxy when they use different origins. Configure this
deliberately rather than disabling browser security.

## 11. First Laravel Models and Migrations

When the Laravel application is working and connected to PostgreSQL,
generate the initial model/migration pairs:

``` bash
php artisan make:model Vehicle -m
php artisan make:model Customer -m
php artisan make:model Booking -m
php artisan make:model Trip -m
php artisan make:model Payment -m
```

This generates model files and migration files. Edit the migrations to
define the correct columns, foreign keys, indexes, and constraints
**before** running migrations for these new tables.

Do not run `php artisan migrate` for these new tables until the
migration definitions have been reviewed.

## 12. Initial API Endpoint Plan

Possible initial REST endpoints:

  Method        Endpoint                      Purpose
  ------------- ----------------------------- ----------------------
  `GET`         `/api/vehicles`               List vehicles
  `POST`        `/api/vehicles`               Create a vehicle
  `GET`         `/api/customers`              List customers
  `POST`        `/api/customers`              Create a customer
  `GET`         `/api/bookings`               List/filter bookings
  `POST`        `/api/bookings`               Create a booking
  `GET`         `/api/bookings/{id}`          View booking details
  `PUT/PATCH`   `/api/bookings/{id}`          Update a booking
  `POST`        `/api/bookings/{id}/cancel`   Cancel a booking
  `POST`        `/api/bookings/{id}/pickup`   Record actual pickup
  `POST`        `/api/bookings/{id}/return`   Record actual return
  `GET`         `/api/reports/summary`        Summary figures

These are planned endpoints, not implemented endpoints yet. Final route
names and response formats will be established as the API is built.

## 13. Security and Operational Notes

-   Keep secrets in environment variables and out of Git.
-   Do not expose PostgreSQL directly to client devices.
-   Do not use development settings such as `APP_DEBUG=true` in
    production.
-   Add authentication and permissions before allowing multiple staff
    members to use the application.
-   Validate all inputs on the server.
-   Protect booking changes and payment records with authorization and
    audit-friendly history.
-   Back up the PostgreSQL database regularly and test restoration.
-   For local-network access, bind the application to the appropriate
    local interface, configure the firewall carefully, and use the host
    computer's local IP address from approved devices.
-   Do not expose the development server directly to the public
    internet.

## 14. Current Progress Checklist

-   [ ] PHP, Composer, Node.js/npm, and PostgreSQL verified
-   [ ] Laravel project created or verified
-   [ ] PostgreSQL database and application user created
-   [ ] Laravel successfully connected to PostgreSQL
-   [ ] Existing migrations completed
-   [ ] React/Vite frontend created
-   [ ] Default React page loads
-   [ ] Initial business rules confirmed
-   [ ] Models and migrations defined
-   [ ] REST API implemented
-   [ ] React connected to API
-   [ ] Booking conflict tests passed
-   [ ] Authentication, backup, and local-network setup completed

## 15. Immediate Next Step

1.  Confirm that the Laravel project is working and
    `php artisan migrate` succeeds.
2.  Confirm that React/Vite runs and displays its starter page.
3.  Create the five models and migration files.
4.  Define the schema carefully, especially booking date ranges and
    status rules.
5.  Implement and test vehicle availability validation before building
    the calendar UI.

The first working milestone is a React page that fetches vehicle data
from a Laravel API backed by PostgreSQL.
