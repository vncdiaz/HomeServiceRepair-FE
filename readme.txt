Home Service Repair FE

React frontend for the Home Service Repair customer desktop experience.

## Setup

```bash
npm install
npm run dev
```

The frontend expects the backend at:

```bash
http://localhost:8080
```

You can override it with:

```bash
VITE_API_BASE_URL=http://localhost:8080 npm run dev
```

Backend location on this machine:

```bash
/Users/vinceedwarddiaz/Downloads/backend-hsr/phonerepair
```

Backend command:

```bash
./mvnw spring-boot:run
```

## Scripts

- `npm run dev` starts the local Vite dev server.
- `npm run build` creates a production build in `dist/`.
- `npm run preview` previews the production build.
- `npm run lint` runs ESLint.

## Implemented Flow

- Customer login uses `POST /auth/login`.
- Customer registration uses `POST /auth/register/customer`.
- OTP verification uses `POST /auth/verify-otp`.
- Booking creation uses `POST /bookings/save`.
- Customer booking history uses `GET /bookings/customer/{customerId}`.
