///|
test "indexed queries agree with scans in inventory order" {
  let stock : Array[Record] = []
  for i in 0..<120 {
    stock.push({
      id: i,
      facts: { "color": (i % 5).to_string(), "place": (i % 7).to_string() },
    })
  }
  let index = Inventory::new(stock)
  for i in -1..<6 {
    for j in -1..<8 {
      let query = {
        "color": if i < 0 {
          ""
        } else {
          i.to_string()
        },
        "place": if j < 0 {
          ""
        } else {
          j.to_string()
        },
      }
      assert_eq(
        index.lookup(query).map(r => r.id),
        candidates(stock, query).map(r => r.id),
      )
    }
  }
}

///|
test "source and result mutations cannot corrupt the index" {
  let rows = bottles()
  let index = Inventory::new(rows)
  rows[0].facts["mark"] = "owl"
  index.lookup({ "mark": "fox" })[0].facts["mark"] = "owl"
  assert_eq(index.lookup({ "mark": "fox" })[0].facts["mark"], "fox")
  assert_eq(index.lookup({ "mark": "owl" })[0].id, 2)
}

///|
test "caller prompt excludes staff-only facts" {
  let rows = bottles()
  rows[0].facts["shelf"] = "A"
  rows[1].facts["shelf"] = "B"
  let inventory = Inventory::new(rows)
  assert_true(inventory.ask({ "shelf": "A" }, []) == Ask("mark"))
  assert_true(inventory.ask(Map([]), ["mark"]) == StaffReview)
  assert_true(
    inventory.ask({ "mark": "owl" }, []) ==
    inventory.ask({ "mark": "absent" }, []),
  )
}

///|
test "indexed prompts agree with scans for broad and selective queries" {
  let rows = synthetic_stock(700)
  let inventory = Inventory::new(rows)
  for place in ["", "42", "absent"] {
    for color in ["", "3", "absent"] {
      let answers = { "place": place, "color": color }
      for skip in [[], ["place"], ["color"], ["place", "color"]] {
        assert_true(
          inventory.ask(answers, skip) == prompt_skipping(rows, answers, skip),
        )
      }
    }
  }
}

///|
test "reject reused IDs but preserve indistinguishable objects" {
  let rows = bottles()
  let duplicate = { id: rows[0].id, facts: rows[1].facts, }
  match Inventory::checked([rows[0], duplicate]) {
    Err(id) => assert_eq(id, rows[0].id)
    Ok(_) => fail("duplicate ID accepted")
  }
  let twin = { id: rows[1].id, facts: rows[0].facts, }
  match Inventory::checked([rows[0], twin]) {
    Err(_) => fail("distinct IDs rejected")
    Ok(index) => assert_eq(index.lookup(Map([])).length(), 2)
  }
}
