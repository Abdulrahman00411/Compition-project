# Validation report

2026-11-28T08:12:36.862Z: 37 passed, 0 failed

| Version | Check | Result |
|---|---|---|
| vulnerable | valid login works: abdullah | PASS |
| vulnerable | valid login works: saim | PASS |
| vulnerable | valid login works: admin | PASS |
| vulnerable | invalid password fails on /login | PASS |
| vulnerable | anonymous is redirected from /dashboard | PASS |
| vulnerable | anonymous is redirected from /admin | PASS |
| vulnerable | anonymous is redirected from /profile/1 | PASS |
| vulnerable | standard user is denied /admin | PASS |
| vulnerable | own profile works | PASS |
| vulnerable | plain search works | PASS |
| vulnerable | logout clears the session | PASS |
| vulnerable | admin reaches admin panel | PASS |
| vulnerable | V1 reports VULNERABLE | PASS |
| vulnerable | V2 reports VULNERABLE | PASS |
| vulnerable | V3 reports VULNERABLE | PASS |
| vulnerable | V4 reports VULNERABLE | PASS |
| vulnerable | V5 reports VULNERABLE | PASS |
| fixed | valid login works: abdullah | PASS |
| fixed | valid login works: saim | PASS |
| fixed | valid login works: admin | PASS |
| fixed | invalid password fails on /login | PASS |
| fixed | anonymous is redirected from /dashboard | PASS |
| fixed | anonymous is redirected from /admin | PASS |
| fixed | anonymous is redirected from /profile/1 | PASS |
| fixed | standard user is denied /admin | PASS |
| fixed | own profile works | PASS |
| fixed | plain search works | PASS |
| fixed | logout clears the session | PASS |
| fixed | admin reaches admin panel | PASS |
| fixed | admin may read another profile | PASS |
| fixed | quick-login works with correct password | PASS |
| fixed | V1 reports NOT VULNERABLE | PASS |
| fixed | V2 reports NOT VULNERABLE | PASS |
| fixed | V3 reports NOT VULNERABLE | PASS |
| fixed | V4 reports NOT VULNERABLE | PASS |
| fixed | V5 reports NOT VULNERABLE | PASS |
| no target | all modules report INCONCLUSIVE/ERROR | PASS |
