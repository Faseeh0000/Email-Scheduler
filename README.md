# Email Scheduler Backend API

This project is a comprehensive backend system for an Email Scheduling and Campaign Management application. It is built using Node.js, Express.js, MongoDB (Mongoose), and uses Agenda for background job processing.

## Table of Contents
1. [Architecture & Tech Stack](#architecture--tech-stack)
2. [Data Models](#data-models)
3. [System Flows](#system-flows)
4. [Step-by-Step Function & API Breakdown](#step-by-step-function--api-breakdown)
5. [Background Jobs](#background-jobs)

---

## Architecture & Tech Stack

- **Framework**: Express.js (Node.js)
- **Database**: MongoDB with Mongoose ORM
- **Authentication**: JSON Web Tokens (JWT) & bcrypt for password hashing
- **Job Scheduler**: Agenda (MongoDB-backed job scheduling)
- **Payments & Subscriptions**: Stripe API
- **Email Delivery**: Nodemailer / SMTP (via `emailService.js`)

---

## Data Models

1. **User**: Stores user credentials, JWT reset tokens, subscription tier (FREE, STARTER, PRO, BUSINESS), email sending limits, Stripe customer/subscription IDs, tracking of emails sent, and an array of reference IDs to their payment transactions.
2. **EmailList**: Represents a group/list of recipients. Users can create multiple lists to organize their contacts.
3. **Recipient**: Represents an individual contact (email address) belonging to a specific `EmailList`.
4. **Campaign**: Represents a scheduled email broadcast. Contains the subject, message body (HTML/Text), a reference to the `EmailList` to send to, and the scheduled time. 
5. **Log**: Tracks the delivery status (`PENDING`, `SENT`, `FAILED`, `REJECT`, `OPENED`) of every single email sent in a campaign.
6. **Transaction**: Stores each invoice or payment attempt details (user references, amount, status, failure message, subscription periods, etc.) for historical tracking and financial metrics.

---

## System Flows

### 1. User Onboarding & Authentication Flow
- User signs up (`/api/auth/signup`).
- User logs in to receive a JWT (`/api/auth/login`).
- If a password is forgotten, they request a reset token via email, then use it to set a new password.

### 2. Subscription Flow
- User views available plans (`/api/subscription/plans`).
- User selects a plan and initiates a Stripe Checkout session (`/api/subscription/checkout`).
- Stripe processes the payment and sends an event to the Webhook (`/api/subscription/webhook`).
- The webhook updates the User's subscription tier and email limits.
- A background job (`reset-subscriptions`) runs daily to reset monthly sending limits based on the billing cycle.

### 3. Campaign Creation & Sending Flow
- User creates an `EmailList` (`/api/lists`).
- User adds `Recipients` to that list either individually or in bulk (`/api/recipents/bulk`).
- User creates a `Campaign`, attaching the `EmailList` and setting a `scheduleTime` (`/api/campaigns`).
- The controller schedules an Agenda job (`send-campaign`) for the specified time.
- When the time arrives, Agenda triggers the job. The job checks limits, fetches recipients, sends emails concurrently (using `p-limit`), and creates `Log` records.
- Emails include a tracking pixel (a 1x1 invisible image).

### 4. Tracking & Analytics Flow
- When a recipient opens an email, the tracking pixel is loaded (`/api/logs/open/:id`).
- The log status updates to `OPENED`.
- The user can view analytics and stats for their campaigns (`/api/campaigns/summary`, `/api/logs/stats`).

---

## Step-by-Step Function & API Breakdown

### Auth Module (`/api/auth`)
*   **`signup`**: Validates input, hashes password, creates a new User with default `FREE` plan, returns User data.
*   **`login`**: Checks email existence, compares hashed password, generates and returns a JWT token.
*   **`forgotPassword`**: Generates a random crypto token, saves it to the user with a 10-min expiration, and sends an email with a reset link.
*   **`resetPassword`**: Takes the token from the URL, validates it against the DB, hashes the new password, and updates the user.

### Subscription Module (`/api/subscription`)
*   **`getPlans`**: Returns hardcoded JSON of all available plans (FREE, STARTER, PRO, BUSINESS) with limits and pricing.
*   **`createCheckoutSession`**: Creates a Stripe Customer (if not exists), then creates a Stripe Checkout Session for the selected plan and returns the session URL.
*   **`getSubscriptionStatus`**: Returns the user's current subscription, emails sent, limit, and synchronizes real-time status from Stripe.
*   **`cancelSubscription`**: Instructs Stripe to cancel the active subscription at the end of the billing period.

### List Module (`/api/lists`)
*   **`createList`**: Creates a new logical group for recipients, tied to the logged-in user.
*   **`getLists`**: Retrieves lists for the user with pagination (page, limit).
*   **`updateList` / `deleteList`**: Standard CRUD operations to rename or remove a list.
*   **`searchRecipients`**: (Note: Controller searches lists by recipient email keyword).

### Recipient Module (`/api/recipents`)
*   **`createRecipent`**: Adds a single email to a specific list.
*   **`createbulkRecipients`**: Accepts an array of emails and a list ID, formatting and inserting them into the DB in one operation via `insertMany`.
*   **`getRecipents`**: Retrieves all recipients for the logged-in user.
*   **`updateRecipent` / `deleteRecipent`**: Updates or removes a recipient.
*   **`searchRecipients`**: Searches recipients by email using regex.

### Campaign Module (`/api/campaigns`)
*   **`createCampaign`**: Checks if the user has reached their `emailLimit`. If not, saves the campaign and calls `scheduleCampaign()` to queue it in Agenda.
*   **`getCampaigns`**: Fetches all campaigns for the user, populating the `emailList` details.
*   **`getCampaignsWithStats`**: Uses MongoDB aggregation to join Campaigns with Logs, calculating total emails, sent count, etc.
*   **`getStats`**: Aggregates Log statuses (PENDING, SENT, FAILED, REJECT, OPENED) for a specific campaign ID.
*   **`updateCampaign` / `deleteCampaign`**: Standard CRUD. Note: Updating a scheduled campaign may require re-scheduling the Agenda job.
*   **`searchCampaigns`**: Searches campaigns by title using regex.

### Log Module (`/api/logs`)
*   **`getCampaignLogs`**: Paginated retrieval of individual email logs for a specific campaign.
*   **`markOpened`**: The tracking pixel endpoint. Finds a log by ID, changes status to `OPENED`, sets `openedAt` timestamp, and returns a 1x1 transparent GIF image.
*   **`getStats`**: Aggregates overall log stats for the system/user.

### Transaction Module (`/api/transactions`)
*   **`getTransactionStats`**: Generates monthly statistics on billing transactions, aggregating:
    - Count of successful payments.
    - Count of failed payments.
    - Total revenue per month.

---

## Background Jobs

The application uses **Agenda** to process asynchronous operations reliably.

### 1. `send-campaign` (in `emailJob.js`)
*   **Trigger**: Triggered at the time specified by `scheduleTime` when a campaign is created.
*   **Flow**:
    1. Fetches the Campaign and its target Recipients.
    2. Initializes a concurrency limiter (`p-limit(50)`).
    3. Iterates over recipients. For each:
        - Checks if the user's `emailLimit` is exceeded.
        - Creates a `Log` entry in `PENDING` state.
        - Appends the tracking pixel HTML `<img>` tag to the message.
        - Attempts to send the email via `sendEmail()` (SMTP).
        - If SMTP instantly rejects, updates log to `REJECT`.
        - On success, updates log to `SENT` and increments the user's `emailsSent` counter.
        - On catch error, updates log to `FAILED`.
    4. Evaluates if any emails failed, updating the overall Campaign status to `SENT` or `PARTIALLY_SENT`.

### 2. `reset-subscriptions` (in `subscriptionJob.js`)
*   **Trigger**: Scheduled as a recurring cron job (`0 0 * * *` - daily at midnight).
*   **Flow**:
    1. Finds all users whose `subscriptionEnd` date has passed (is in the past).
    2. Iterates over these expired users.
    3. Resets `emailsSent` to 0.
    4. Sets `emailLimit` back to their current plan's predefined limit.
    5. Extends `subscriptionStart` and `subscriptionEnd` by 30 days to start the new cycle.
    6. Saves the updated user records.

---

## Transaction & Webhook Tracking Changes (July 2026)

### What Changes Were Made
1. **Transaction Data Model**: Introduced a `Transaction` Mongoose schema to store structured historical records of user invoices and billing/payment attempts.
2. **User Relationship**: Added a `transactions` array referencing the `Transaction` records to the `User` schema.
3. **Stripe Webhook Handlers**: Updated Stripe webhook receivers (`invoice.payment_succeeded` and `invoice.payment_failed`) to construct and save a new `Transaction` document containing User reference IDs and payment telemetry, and push the reference to the user's `transactions` list.
4. **Monthly Aggregation Stats Route**: Added a controller method and Express route `/api/transactions/stats` (protected by JWT middleware) to aggregate total monthly payment attempts (counts of successful/failed payments, and sum total of revenue generated).

### Why We Made These Changes
- **Payment Audits**: Storing precise customer invoicing/payment statuses is critical for customer support, billing dispute resolution, and subscription management.
- **Analytics & Revenue Reporting**: The monthly statistics endpoint aggregates telemetry directly from database transaction records, allowing administrative or visual dashboards to monitor subscription health, monthly recurring revenue growth, and checkout conversion rates.
