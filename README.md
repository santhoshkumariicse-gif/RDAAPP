# Lorry Driver Booking Platform
A full-stack logistics platform to connect Lorry Owners and Drivers.

## Architecture V2 (Bookings System)
This platform has been successfully migrated to the modern **Bookings Architecture**. The legacy "Loads and Dispatch Offers" bidding system has been entirely deprecated and removed across the Backend, Web Dashboard, and Flutter Mobile App.

### Core Workflows
- **Owners**: Browse available drivers and Lorry inventory, and directly book drivers for specific dates and rates via the `CreateBookingScreen`.
- **Drivers**: View their assigned bookings in the `DriverHomeScreen`. They can update their booking lifecycle (`Pending` -> `Confirmed` -> `In Progress` -> `Completed`) using the action buttons.

## Tech Stack
- **Backend**: Node.js, Express, Prisma ORM (PostgreSQL), Entra ID authentication.
- **Frontend**: React 18, Vite, TailwindCSS.
- **Mobile**: Flutter 3+, Riverpod State Management, Dio.

## Developer Setup
Please see `complete_documentation/PROCESS_DOCUMENTATION.md` and `DEPLOYMENT.md` for local testing and deployment strategies.
