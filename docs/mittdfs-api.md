# mittDFS API Reference

Base URL: `https://mittdfs.no`

All endpoints accept `Content-Type: application/json` unless noted. Auth is cookie-based (ASP.NET Forms Authentication).

## Auth Cookies


| Cookie              | Purpose                                           |
| ------------------- | ------------------------------------------------- |
| `.EPiServerLogin`   | User identity/session — presence = authenticated |
| `ASP.NET_SessionId` | Session state                                     |
| `BrowserId`         | Browser identifier                                |

---

## Auth Endpoints

### POST /Auth/Login

Authenticate with username and password.

**Body:**

```json
{ "username": "skytter-id-or-email", "password": "..." }
```

**Statuses:**


| Status                       | Meaning                                              |
| ---------------------------- | ---------------------------------------------------- |
| `SUCCESSFULLY_LOGGED_IN`     | Cookies set, done                                    |
| `WRONG_USERNAME_OR_PASSWORD` | Invalid credentials                                  |
| `USER_IS_LOCKED`             | Account locked                                       |
| `USER_DELETED_FROM_WINORG`   | Account deleted                                      |
| `TWO_FACTOR_REQUIRED`        | OTP needed (returns`emailAvailable`, `smsAvailable`) |
| `TWO_FACTOR_UNAVAILABLE`     | No email/phone on account for 2FA                    |

### POST /Auth/SendOtpOnSms

Send OTP code via SMS. Same body as `/Auth/Login`.

**Statuses:** `OTP_DISPATACHED`, `OTP_DISPATCH_FAILED`, `WRONG_USERNAME_OR_PASSWORD`

### POST /Auth/SendOtpOnMail

Send OTP code via email. Same body and statuses as SMS.

### POST /Auth/VerifyOtp

Verify OTP and complete login.

**Body:**

```json
{ "username": "...", "password": "...", "oneTimePassword": "123456" }
```

**Statuses:** `SUCCESSFULLY_LOGGED_IN`, `OTP_VERIFICATION_FAILED`, `WRONG_USERNAME_OR_PASSWORD`

### POST /Auth/ForgotPassword

Request password reset.

**Body:**

```json
{ "username": "skytter-id-or-email" }
```

**Statuses:** `PASSWORD_SENT`, `USER_NOT_FOUND`, `EMAIL_UNAVAILABLE`

### POST /Auth/Logout

Ends the session. Alternatively, delete the three auth cookies client-side.

---

## Calendar / Events

### GET /api/calendar

Event listing. Alias: `/api/events`. Requires auth for `mine`, `friends`, `myGunTeam` tabs.

**Query params:**


| Param                | Values                                                    |
| -------------------- | --------------------------------------------------------- |
| `tab`                | `all`, `mine`, `friends`, `myGunTeam`, or omit for nearby |
| `lat`, `lng`         | Coordinates (nearby tab)                                  |
| `dateFrom`, `dateTo` | `YYYY-MM-DD`                                              |
| `includeLocalEvents` | `true` / `false`                                          |
| `blockId`            | Block/page reference ID (e.g.`293143`)                    |
| `currentBlock`       | Alternative to`blockId`                                   |

**Unauthenticated response:** `{ filters, tables }` — events grouped in tables with columns.

**Authenticated response:** `{ filters, events }` — events grouped by year/month. Includes extra fields: `currentUserRegistered`, `unregisterUrl`, `registrationFrom`/`registrationTo`, `addToCalendarUrl`, `liveLink`.

### GET /api/eventresult

Competition results for a specific event.


| Param     | Type   | Description                    |
| --------- | ------ | ------------------------------ |
| `eventId` | string | Event ID (from URL or calendar |

Tabs: "Pr. klasse" (by class), "Mitt skytterlag" (my club).

### GET /api/addToCalendar/ {eventId}

Download calendar file (.ics) for an event.

### POST /api/unregister/ {eventId}/ {arrType}/ {skytterId}

Unregister from an event. Requires auth.

- `eventId` — event ID
- `arrType` — event type (e.g. `STEVNE`)
- `skytterId` — user's Skytter-ID

---

## Registration (Påmelding)

Target-based registration via ASP.NET WebForms AJAX services. All POST, all `Content-Type: application/json; charset=utf-8`.

### POST /AjaxServices/RegistrationService.asmx/TargetCommand

Register, reserve, or delete a target slot.

**Body:**

```json
{
    "commandName": "save | delete | reserve | cancelMoveReservation",
    "currentExercise": "{JSON-stringified ExerciseModel}",
    "groupId": 1,
    "isPartOfBatchRegistration": false,
    "modifiedTarget": "{JSON-stringified TargetModel}",
    "gunClassesRegular": "[{\"CompetenceId\":\"JEG\",\"CompetenceName\":\"Jegerklassen\"}]",
    "gunClassesTerrain": "[]"
}
```

**ExerciseModel:** `{ EventId, ArrType, OrganizerActorId, ExerciseId, Date }`

**TargetModel:** `{ ActorId, GunClass, SmallCaliber, TargetId, Confirmed, ConditionsAccepted }`

**Response:** `{ html, targetGroupStatus, isBookedToCurrentActor, isMovingReservation, ErrorMessage? }`

### POST /AjaxServices/RegistrationService.asmx/LoadTargetGroup

Reload a target group's HTML.

**Body:** `{ currentExercise, groupId, gunClassesRegular, gunClassesTerrain }`

### POST /AjaxServices/RegistrationService.asmx/CancelMoveReservation

Cancel a pending reservation move.

---

## Member / Actor Lookup

### POST /AjaxServices/SearchActorService.asmx/GetActorData

Get member data by SkytterId.

**Body:** `{ "actorId": 3490463 }`

**Response:**

```json
{
    "ActorId": 3490463,
    "DisplayName": "Lukas Rysjedal",
    "AssociationName": "Leikanger Skyttarlag",
    "GunteamActorId": 10613,
    "RegularGunClassCode": "JEG",
    "IndoorGunClassCode": "JEG",
    "TerrainGunClassCode": "",
    "Gender": "M",
    "IsFriend": false
}
```

### POST /AjaxServices/SearchActorService.asmx/AssociationAndFriendsSearch

Search members by name.

**Body:** `{ "nameContains": "Lukas", "associationName": "Leikanger", "associationId": "10613", "maxRows": 20 }`

**Response:** Array of `{ ActorId, DisplayName, AssociationName, IsFriend }`

### POST /AjaxServices/SearchActorService.asmx/GetActorCategoryCode

Get member's category code.

**Body:** `{ "actorId": "3490463" }`

**Response:** `{ "CategoryCode": "KUR" }`

---

## Bookmarks

### POST /api/bookmark/update

Save a bookmark. **Body:** `{ "Name": "...", "PageReferenceId": "...", "QueryString": "?..." }`

### POST /mine-snarveier/Remove

Remove a bookmark. **Body:** FormData with `pageReferenceId`.

---

## Shooting Range Registry

Base URL is dynamic (passed as `apiUrl` prop from server-rendered HTML).


| Endpoint                                               | Method | Params                            |
| ------------------------------------------------------ | ------ | --------------------------------- |
| `{apiUrl}GetDistricts`                                 | GET    | none                              |
| `{apiUrl}GetRegions?districtId={id}`                   | GET    | `districtId`                      |
| `{apiUrl}GetTeams?regionId={id}`                       | GET    | `regionId`                        |
| `{apiUrl}HentAnlegg?teamId={id}`                       | GET    | `teamId`                          |
| `{apiUrl}HentSkytebaner?gunTeamId={id}&anleggsId={id}` | GET    | `gunTeamId`, `anleggsId`          |
| `{apiUrl}HentInspeksjonstyper`                         | GET    | none (admin only)                 |
| `{apiUrl}{inspectionType}Inspection`                   | POST   | FormData (files, inspection data) |

---

## Membership Card

### GET /hovedside/mitt-dfs/medlemskort/

Returns HTML with member data. Requires `.EPiServerLogin` cookie.

Fields: Skytter-ID, name, club, class, member type, DOB, address

## Notes

- No OAuth or API keys — session cookies only
- All cookies are encrypted server-side (AES + HMAC)
- Cross-origin requests blocked — must proxy server-side
- `OTP_DISPATACHED` is misspelled in the actual API response (not a typo in this doc)
