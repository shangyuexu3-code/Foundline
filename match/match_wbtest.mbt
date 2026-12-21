///|
fn bottles() -> Array[Record] {
  [
    { id: 1, facts: { "item": "bottle", "color": "blue", "mark": "fox" }, },
    { id: 2, facts: { "item": "bottle", "color": "blue", "mark": "owl" }, },
  ]
}

///|
test "never reveal the mark" {
  assert_true(prompt(bottles(), { "color": "blue" }) == Ask("mark"))
}

///|
test "correction recovers candidates" {
  let a = { "mark": "fox" }
  assert_eq(candidates(bottles(), a)[0].id, 1)
  a["mark"] = "owl"
  assert_eq(candidates(bottles(), a)[0].id, 2)
}

///|
test "conflicts and duplicates need staff" {
  let b = bottles()[0]
  assert_true(prompt([b, b], {}) == StaffReview)
  assert_true(prompt([b], { "color": "red" }) == StaffReview)
}

///|
test "single candidate still needs evidence" {
  assert_true(prompt([bottles()[0]], {}) == Ask("mark"))
}

///|
test "prefer balanced split over a rare mark" {
  let rows : Array[Record] = []
  for i in 0..<4 {
    rows.push({
      id: i,
      facts: {
        "mark": if i == 0 {
          "fox"
        } else {
          "owl"
        },
        "place": if i < 2 {
          "gym"
        } else {
          "hall"
        },
      },
    })
  }
  assert_true(prompt(rows, Map([])) == Ask("place"))
}

///|
test "unknown mark does not cause repeated questions" {
  let rows = bottles()
  rows[0].facts["place"] = "gym"
  rows[1].facts["place"] = "hall"
  assert_true(prompt_skipping(rows, Map([]), ["mark"]) == Ask("place"))
  assert_true(prompt_skipping(rows, Map([]), ["mark", "place"]) == StaffReview)
  assert_true(
    prompt_skipping(rows, { "place": "gym" }, ["mark"]) == StaffReview,
  )
  assert_eq(candidates(rows, Map([])).length(), 2)
}
