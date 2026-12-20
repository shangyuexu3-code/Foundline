///|
test "staff reasons never change caller-facing review message" {
  let stock = bottles()
  let conflict = { "color": "red" }
  let verified = { "color": "blue", "mark": "owl" }
  assert_true(review_reason(stock, conflict) == NoCandidate)
  assert_true(review_reason(stock, verified) == VerifyInPerson)
  assert_true(prompt(stock, conflict) == prompt(stock, verified))
  assert_true(review_reason(stock, { "mark": "fox" }) == MissingEvidence)
  assert_true(
    review_reason([stock[0], stock[0]], { "mark": "fox" }) == Ambiguous,
  )
}
