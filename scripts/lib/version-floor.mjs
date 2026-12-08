// Historical regression suites check a stable release floor. Fork prereleases
// retain their numeric base, but sort below the stable release of the same base.
export function meetsStableFloor(version, floor) {
  const [base, prerelease] = version.split("+")[0].split("-");
  const parts = base.split(".").map(Number);
  const minimum = floor.split(".").map(Number);
  for (let i = 0; i < minimum.length; i++) {
    if (parts[i] !== minimum[i]) return parts[i] > minimum[i];
  }
  return !prerelease;
}
