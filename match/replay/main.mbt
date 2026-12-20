///|
fn main {
  let stock : Array[@match.Record] = [
    { id: 1, facts: { "color": "blue", "mark": "fox" }, },
    { id: 2, facts: { "color": "blue", "mark": "owl" }, },
  ]
  let inventory = @match.Inventory::new(stock)
  let answers = { "color": "blue" }
  for mark in ["", "fox", "owl", "unknown"] {
    answers["mark"] = mark
    let rows = inventory.lookup(answers)
    let message = match @match.prompt(rows, answers) {
      Ask(field) => "describe " + field
      StaffReview => "staff review"
    }
    let reason = match @match.review_reason(rows, answers) {
      NoCandidate => "no candidate"
      Ambiguous => "multiple candidates"
      MissingEvidence => "insufficient evidence"
      VerifyInPerson => "verify in person"
    }
    println("caller: " + message)
    println(
      "staff only: " +
      reason +
      " | " +
      rows.map(row => row.id.to_string()).join(","),
    )
  }
}
