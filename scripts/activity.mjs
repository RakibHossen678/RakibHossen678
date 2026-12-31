import { writeFileSync } from 'node:fs';

const query = `query {
  user(login: "RakibHossen678") {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { weekday contributionLevel } }
      }
    }
  }
}`;
const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + process.env.GH_TOKEN },
  body: JSON.stringify({ query })
});
if (!response.ok) throw Error('GitHub returned ' + response.status);
const { data, errors } = await response.json();
if (errors) throw Error(errors[0].message);
const { weeks, totalContributions } = data.user.contributionsCollection.contributionCalendar;
if (weeks.length < 52) throw Error('Incomplete contribution calendar');

const colors = ['#203747','#205c61','#23887d','#48bfa0','#9cf2cd'];
const cells = [];
const route = [];
weeks.forEach(({ contributionDays }, i) => {
  const days = i % 2 ? contributionDays.toReversed() : contributionDays;
  for (const { weekday, contributionLevel } of days) {
    const x = 24 + i * 18, y = 61 + weekday * 18;
    const level = ['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'].indexOf(contributionLevel);
    cells.push(`<rect x="${x}" y="${y}" width="14" height="14" rx="3" fill="${colors[level]}"/>`);
    route.push([x+7,y+7]);
  }
});
// Travel up and down adjacent weeks, returning below the calendar.
const width = weeks.length * 18 + 44;
route.push([width-12,route.at(-1)[1]], [width-12,198], [12,198], [12,route[0][1]],route[0]);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 214">
<style>
@keyframes travel {to {stroke-dashoffset:-10000}}
.snake {animation:travel 46s linear infinite}
@media (prefers-reduced-motion:reduce){.snake{display:none}}
</style>
<rect width="100%" height="100%" rx="16" fill="#0b1d2b"/>
<text x="24" y="36" font-family="Verdana,sans-serif" font-size="20" fill="#e7fff7">${totalContributions.toLocaleString('en-US')} contributions over the past year</text>
${colors.map((c,i)=>`<rect x="${width-110+i*18}" y="23" width="14" height="14" rx="3" fill="${c}"/>`).join('')}
${cells.join('\n')}
<path class="snake" d="M${route.join(' ')}" pathLength="10000" stroke="#ffbd80" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="142 9858" fill="none"/>
</svg>\n`;
writeFileSync('assets/activity.svg',svg);
console.log(totalContributions, cells.length);
