// Writes the resume and its Schema.org data into index.html at build time, from src/data/resume.ts,
// so search engines and readers without JavaScript get the content with the first response.
// React replaces the static resume when the app starts.
import type { Plugin } from 'vite'
import { formatPeriod, resume, type Experience } from '../src/data/resume.ts'

const { contact, identity } = resume
const site = contact.website

const esc = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const link = (url: string, text: string) => `<a href="${esc(encodeURI(url))}">${esc(text)}</a>`
const list = (items: string[]) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`

export const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${site}#website`,
      url: site,
      name: resume.name,
      alternateName: [resume.nameFa, 'hesamjavadi.ir'],
      inLanguage: 'en',
      publisher: { '@id': `${site}#person` },
    },
    {
      '@type': 'ProfilePage',
      '@id': `${site}#page`,
      url: site,
      name: `${resume.name} (${resume.nameFa})`,
      inLanguage: 'en',
      isPartOf: { '@id': `${site}#website` },
      mainEntity: { '@id': `${site}#person` },
    },
    {
      '@type': 'Person',
      '@id': `${site}#person`,
      name: resume.name,
      alternateName: resume.nameFa,
      givenName: resume.firstName,
      familyName: resume.lastName,
      url: site,
      description: identity.en,
      jobTitle: ['Software Engineer', 'Backend Developer'],
      worksFor: { '@type': 'Organization', name: resume.experiences[0].company },
      address: { '@type': 'PostalAddress', addressLocality: 'Tehran', addressCountry: 'IR' },
      knowsAbout: ['C#', '.NET', 'ASP.NET Core', 'Backend Development', 'Software Architecture'],
      sameAs: [contact.linkedin, contact.github],
    },
  ],
}

const jobHtml = (job: Experience) => `
<h3>${esc(job.company)}</h3>
<p>${esc(job.position)}, ${esc(job.location)}, ${esc(formatPeriod(job.start, job.end))}${job.product ? `. Product: ${esc(job.product)}` : ''}</p>
${list(job.responsibilities.map(esc))}${job.links ? list(job.links.map((l) => link(l.url, l.text))) : ''}`

export const resumeHtml = () => `<div class="static-resume">
<h1>${esc(resume.name)} (<span lang="fa" dir="rtl">${esc(resume.nameFa)}</span>)</h1>
<p>${esc(identity.en)}</p>
<p lang="fa" dir="rtl">${esc(identity.fa)}</p>
${list([
  link(`mailto:${contact.email}`, contact.email),
  link(contact.linkedin, 'LinkedIn'),
  link(contact.github, 'GitHub'),
  link(resume.cvUrl, 'Download CV (PDF)'),
])}
<h2>Summary</h2>
<p>${esc(resume.summary)}</p>
<h2>Experience</h2>${resume.experiences.map(jobHtml).join('')}
<h2>Skills</h2>
${list(resume.skills.map((g) => `${esc(g.category)}: ${esc(g.skills.map((skill) => skill.name).join(', '))}`))}
<h2>Education</h2>
${list(resume.education.map((e) => `${esc(e.institution)}, ${esc(e.degree)}, ${esc(e.start)} – ${esc(e.end)}`))}
</div>`

/** Puts `html` in place of a marker comment, and fails the build if the marker has gone. */
const fill = (page: string, marker: string, html: string) => {
  if (!page.includes(marker)) throw new Error(`index.html has no ${marker}`)
  return page.replace(marker, () => html)
}

export const staticHtml = (): Plugin => ({
  name: 'static-html',
  transformIndexHtml: {
    order: 'pre',
    handler: (page) => {
      // "<" is escaped so no text can close the script element.
      const json = JSON.stringify(structuredData).replace(/</g, '\\u003c')
      const withData = fill(page, '<!--structured-data-->', `<script type="application/ld+json">${json}</script>`)
      return fill(withData, '<!--static-resume-->', resumeHtml())
    },
  },
})
