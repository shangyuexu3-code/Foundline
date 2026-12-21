///|
pub(all) struct Record {
  id : Int32
  facts : Map[String, String]
}

///|
#derive(Debug, Eq)
pub(all) enum Prompt {
  Ask(String)
  StaffReview
}

///|
pub fn candidates(
  stock : Array[Record],
  answers : Map[String, String],
) -> Array[Record] {
  stock.filter(fn(row) {
    for field in ["item", "color", "place", "mark"] {
      if answers.get(field).unwrap_or("") != "" &&
        answers.get(field) != row.facts.get(field) {
        return false
      }
    }
    true
  })
}

///|
pub fn prompt(stock : Array[Record], answers : Map[String, String]) -> Prompt {
  prompt_skipping(stock, answers, [])
}

///|
pub fn prompt_skipping(
  stock : Array[Record],
  answers : Map[String, String],
  skipped : Array[String],
) -> Prompt {
  choose_question(candidates(stock, answers), answers, skipped)
}

///|
fn choose_question(
  rows : Array[Record],
  answers : Map[String, String],
  skipped : Array[String],
) -> Prompt {
  if rows.is_empty() {
    return StaffReview
  }
  let mut best = rows.length()
  let mut question = StaffReview
  for field in ["mark", "item", "place", "color"] {
    if skipped.contains(field) || answers.get(field).unwrap_or("") != "" {
      continue
    }
    let sizes : Map[String, Int32] = Map([])
    let mut worst = 0
    for row in rows {
      let key = row.facts.get(field).unwrap_or("")
      if key == "" {
        worst = rows.length()
        break
      }
      let n = sizes.get(key).unwrap_or(0) + 1
      sizes[key] = n
      if n > worst {
        worst = n
      }
    }
    if worst < best {
      best = worst
      question = Ask(field)
    }
  }
  if rows.length() == 1 &&
    !skipped.contains("mark") &&
    answers.get("mark").unwrap_or("") == "" &&
    rows[0].facts.get("mark").unwrap_or("") != "" {
    return Ask("mark")
  }
  question
}
