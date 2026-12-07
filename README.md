# Unfazed

## Client accounts and messaging

Clients can create an account with a username, email, and password. Email
verification is currently disabled. A signed-in client booking for themselves
is linked automatically when the booking email matches the account email; only
activity from that booking onward is visible. Guest bookings and previous
therapy history remain private until the therapist explicitly links the
account from the client's profile.

Therapist profile photos may be HTTPS image links or JPEG, PNG, and WebP uploads
up to 2 MB. Uploaded images are stored in MongoDB. Therapist online status is a
manual profile setting. Chat messages are stored per therapist-client record
and are available to both authenticated participants.