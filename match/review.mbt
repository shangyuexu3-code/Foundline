///|
#derive(Debug, Eq)
pub(all) enum ReviewReason {
  NoCandidate
  Ambiguous
  MissingEvidence
  VerifyInPerson
}

///|
pub fn review_reason(
  rows : Array[Record],
  answers : Map[String, String],
) -> ReviewReason {
  let pool = candidates(rows, answers)
  if pool.is_empty() {
    return NoCandidate
  }
  if pool.length() > 1 {
    return Ambiguous
  }
  if answers.get("mark").unwrap_or("") == "" {
    return MissingEvidence
  }
  for key in ["item", "place", "color"] {
    if answers.get(key).unwrap_or("") != "" {
      return VerifyInPerson
    }
  }
  MissingEvidence
}
