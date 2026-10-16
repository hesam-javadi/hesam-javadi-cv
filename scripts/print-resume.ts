// Prints the site's resume data as JSON (used by scripts/resume-pdf.py).
// Run: node --experimental-strip-types --no-warnings scripts/print-resume.ts
import { resume } from '../src/data/resume.ts'

console.log(JSON.stringify(resume))
