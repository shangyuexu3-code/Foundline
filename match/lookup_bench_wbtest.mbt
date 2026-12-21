///|
fn synthetic_stock(n : Int32) -> Array[Record] {
  let rows : Array[Record] = []
  for i in 0..<n {
    rows.push({
      id: i,
      facts: { "place": (i % 100).to_string(), "color": (i % 7).to_string() },
    })
  }
  rows
}

///|
test "bench scan 10k" (b : @bench.T) {
  let rows = synthetic_stock(10000)
  let q = { "place": "42", "color": "3" }
  b.bench(fn() { b.keep(candidates(rows, q)) })
}

///|
test "bench indexed 10k including result copies" (b : @bench.T) {
  let index = Inventory::new(synthetic_stock(10000))
  let q = { "place": "42", "color": "3" }
  b.bench(fn() { b.keep(index.lookup(q)) })
}
