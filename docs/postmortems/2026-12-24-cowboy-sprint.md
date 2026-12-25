# Postmortem: Cowboy sprint defects

- Date: 2026-12-24
- Impact: found in review before anything was committed.

| Defect | Cause | Fix |
|--------|-------|-----|
| The walk line did not follow Dock changes | Bounds were read only at launch and after a drag | `main.js` re-reads the work area every 500 ms |
| Arms looked detached when sitting | The sit offset applied to the body and again to the arms inside it | Poses are now computed from shared joints |
| Idle and turn poses were missing, and the summary did not say so | The result was not compared with the agreed plan | Both states added, with tests |
| The walk timer kept running after the window closed | No `closed` handler | Timers are cleared and `win` is reset on close |

## Lessons

- Run the real app before reporting a sprint as done. The cowboy sprint only had logic tests and a syntax check.
- Compare the result with the agreed plan, and name anything left out.
