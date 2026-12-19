///|
pub struct Inventory {
  rows : Array[Record]
  buckets : Map[String, Map[String, Array[Record]]]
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
pub fn Inventory::lookup(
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
  candidates(pool, answers).map(snapshot)
}
