/** "+5", "-3" or "0". */
export function signed(points: number): string {
  return points > 0 ? `+${points}` : String(points)
}

/** "+5 points", "-1 point" or "0 points". */
export function pointsText(points: number): string {
  return `${signed(points)} ${Math.abs(points) === 1 ? "point" : "points"}`
}
