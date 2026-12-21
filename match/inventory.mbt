///|
pub struct Inventory {
  priv rows : Array[Record]
  priv buckets : Map[String, Map[String, Array[Record]]]
}

///|
fn snapshot(row : Record) -> Record {
  { id: row.id, facts: row.facts.copy(), }
}

///|
pub fn Inventory::new(stock : Array[Record]) -> Inventory {
  let rows = stock.map(snapshot)
  let buckets : Map[String, Map[String, Array[Record]]] = Map([])
  for field in ["item", "color", "place", "mark"] {
    let groups : Map[String, Array[Record]] = Map([])
    for row in rows {
      let value = row.facts.get(field).unwrap_or("")
      if value == "" {
        continue
      }
      match groups.get(value) {
        Some(group) => group.push(row)
        None => groups[value] = [row]
      }
    }
    buckets[field] = groups
  }
  { rows, buckets, }
}

///|
fn Inventory::matching_rows(
  self : Inventory,
  answers : Map[String, String],
) -> Array[Record] {
  let mut pool = self.rows
  for field, groups in self.buckets {
    let value = answers.get(field).unwrap_or("")
    if value == "" {
      continue
    }
    match groups.get(value) {
      None => return []
      Some(group) => if group.length() < pool.length() { pool = group }
    }
  }
  candidates(pool, answers)
}

///|
pub fn Inventory::lookup(
  self : Inventory,
  answers : Map[String, String],
) -> Array[Record] {
  self.matching_rows(answers).map(snapshot)
}

///|
/// Caller-facing entry point. Never return stored records or staff reasons.
pub fn Inventory::ask(
  self : Inventory,
  answers : Map[String, String],
  skipped : Array[String],
) -> Prompt {
  choose_question(self.matching_rows(answers), answers, skipped)
}

///|
/// Validate external stock before building a snapshot.
pub fn Inventory::checked(stock : Array[Record]) -> Result[Inventory, Int32] {
  let seen : Map[Int32, Bool] = Map([])
  for row in stock {
    if seen.contains(row.id) {
      return Err(row.id)
    }
    seen[row.id] = true
  }
  Ok(Inventory::new(stock))
}
