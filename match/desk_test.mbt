///|
/// End-to-end acceptance scenario using only the public package API.
test "desk handles correction, withdrawn evidence and unknown marks" {
  let stock : Array[@foundline.Record] = [
    {
      id: 7,
      facts: { "item": "bottle", "color": "blue", "mark": "fox", "shelf": "A" },
    },
    {
      id: 8,
      facts: { "item": "bottle", "color": "blue", "mark": "owl", "shelf": "B" },
    },
  ]
  let desk = match @foundline.Inventory::checked(stock) {
    Ok(index) => index
    Err(_) => fail("fixture must have unique IDs")
  }
  let answers = { "item": "bottle", "color": "blue" }
  assert_true(desk.ask(answers, []) == Ask("mark"))
  answers["mark"] = "star"
  assert_true(desk.ask(answers, []) == StaffReview)
  assert_true(
    @foundline.review_reason(desk.lookup(answers), answers) == NoCandidate,
  )
  answers["mark"] = "owl"
  assert_true(desk.ask(answers, []) == StaffReview)
  let hits = desk.lookup(answers)
  assert_eq(hits.length(), 1)
  assert_eq(hits[0].id, 8)
  assert_true(@foundline.review_reason(hits, answers) == VerifyInPerson)
  answers["mark"] = ""
  assert_true(desk.ask(answers, ["mark"]) == StaffReview)
  assert_true(
    @foundline.review_reason(desk.lookup(answers), answers) == Ambiguous,
  )
}
