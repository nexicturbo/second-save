// Train, mail car and route map. All geometry lives here.
function panorama(location) {
  const index = Math.min(3, stations.indexOf(location.split(' ')[0]))
  const x = [71, 247, 431, 620][index]
  const repeat = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join('')
  const tree = (x,y,k,color) => '<g transform="translate('+x+' '+y+') scale('+k+')" fill="'+color+'"><path d="M-2 0v-5h-9l6-10h-4l6-10h-3l6-13 6 13H3l6 10H5l6 10H2v5z"/></g>'
  const stars = repeat(42, i => '<circle cx="'+(i*89%727)+'" cy="'+(7+i*37%48)+'" r="'+(i%6?0.68:1.18)+'" fill="#e6f0c8"/>')
  const pines = repeat(35,i=>tree(i*21+3,92,(i%5*0.11+0.32).toFixed(2),'#16585f'))
  const sleepers = repeat(55,i=>'<path d="M'+(i*14)+' 106l-3 6" stroke="#719899" stroke-width="5"/>')
  const labels = repeat(4,i=>{
    const left = [71,247,431,620][i]
    return '<circle cx="'+left+'" cy="119" r="'+(i===index?5:2.5)+'" fill="'+(i===index?'#ffac5f':'#fdf3cb')+'"/><text x="'+left+'" y="138" fill="'+(i===index?'#ffb777':'#f7ecd0')+'" font-size="14" font-family="monospace" font-weight="bold" text-anchor="middle">'+stations[i].toUpperCase()+'</text>'
  })
  return `<svg viewBox="0 0 720 148" aria-hidden="true">
  <rect width="720" height="148" fill="#1d414f"/>
  <path d="M0 42Q289 17 720 41V94H0Z" fill="#295567"/>
  ${stars}<circle cx="538" cy="31" r="20" fill="#ffe0a1"/>
  <path d="M0 63L64 32 95 48 167 12 238 48 266 39 323 65 384 43 424 10 483 50 515 39 563 57 650 12 720 57V98H0Z" fill="#3d7680"/>
  <path d="M128 32L167 12 205 31 173 24 162 30 164 21 144 32 149 25Z M395 34L424 10 460 34 431 22 435 29 417 22Z M598 39L650 12 691 38 667 31 647 22 649 27 623 31Z" fill="#b4d3c4"/>
  <path d="M0 49L64 69 163 59 218 71 340 39 438 70 515 50 592 67 720 37V100H0Z" fill="#255e69"/>
  ${pines}
  <path d="M0 84L125 74 242 81 338 78 525 77 627 60 720 80V106H0Z" fill="#113c46"/>
  <path d="M343 79H530L479 84 504 89 359 98 407 88Z" fill="#589499"/>
  <path d="M388 82h74m-22 4h32m-68 4h27m24-9h43" stroke="#b1d4c7" stroke-width="1.6"/>
  <g transform="translate(29 45)">
    <path d="M0 45V7l24-9 24 9v38" fill="#db7650"/>
    <path d="M-4 8L24-4 52 8" fill="none" stroke="#102e39" stroke-width="5"/>
    <path d="M8 13h7v10H8zm14 0h7v10h-7zm14 0h7v10h-7z" fill="#ffe196"/>
    <path d="M17 45V29H31V45M2 1v-13h10V-4" fill="#642f33"/>
    <path d="M6-17q-4-11 10-11t15-6" fill="none" stroke="#91b8b4" stroke-width="5" stroke-linecap="round"/>
  </g>
  ${tree(98,88,.91,'#092b35')}${tree(123,90,1.44,'#092b35')}${tree(144,91,.84,'#092b35')}
  ${tree(210,95,1.38,'#0d2c35')}${tree(231,91,1.92,'#0d2c35')}${tree(253,91,1.17,'#0d2c35')}
  <path d="M264 94V62h33v32" fill="#dba95f"/><path d="M259 62l21-13 22 13Z" fill="#e8623e"/>
  <path d="M273 93V71h14v22" fill="#713c33"/><rect x="276" y="75" width="8" height="5" fill="#ffe6a7"/>
  <g transform="translate(584 27)">
    <path d="M0 66V29Q23-4 46 29V66" fill="#e2b470"/>
    <path d="M-2 30Q4 11 23 10T48 30Z" fill="#b24534"/>
    <path d="M23 13V-5l18 6-18 5" fill="#fb8552" stroke="#fb8552" stroke-width="2"/>
    <path d="M9 38h6v8H9zm11 0h6v8h-6zm11 0h6v8h-6z" fill="#fff7c6"/>
    <path d="M15 66V51h16v15" fill="#743f36"/>
  </g>
  ${tree(651,90,1.12,'#0d303a')}${tree(679,93,1.56,'#0d303a')}${tree(704,93,1.01,'#0d303a')}
  <path d="M0 95Q190 87 346 96T720 91V149H0Z" fill="#0e2935"/>
  ${sleepers}<path d="M0 105H720" stroke="#f7d998" stroke-width="3"/>
  <path d="M0 119H720" stroke="#659498" stroke-width="1.5"/>${labels}
  <g transform="translate(${x} 102)">
   <path d="M50-20L103-38V-4L50-11Z" fill="#ffce69" opacity=".33"/>
   <path fill="#ef7037" stroke="#0b2432" stroke-width="2" d="M-58-28h45v23h-45z"/>
   <path d="M-61-29h51" stroke="#ffdb96" stroke-width="4"/>
   <rect x="-46" y="-24" width="21" height="14" fill="#fff0bc"/>
   <path d="M-46-24l10.5 8L-25-24" fill="none" stroke="#ab3923" stroke-width="2"/>
   <path d="M-10-6V-39H17V-26H46Q54-25 54-16V-5Z" fill="#f4a436" stroke="#102631" stroke-width="2"/>
   <path d="M-14-40H21M-11-9H55M32-25V-37M28-38h10" stroke="#dc4724" stroke-width="5"/>
   <path d="M-4-34H10V-21H-4Z" fill="#15313e"/><path d="M-3-33h6v10H-3Z" fill="#ffe8a3"/>
   <path d="M22-19H42M-61-4H58" stroke="#5b302a" stroke-width="4"/>
   <circle cx="54" cy="-16" r="5" fill="#ffe68d"/>
   ${[-50,-21,-3,16,37].map(n=>'<circle cx="'+n+'" cy="-4" r="7" fill="#0c2330" stroke="#da7446" stroke-width="1.5"/><circle cx="'+n+'" cy="-4" r="2.5" fill="#ffd688"/>').join('')}
   <path d="M-3-4L17-8 37-4" stroke="#fecb78" stroke-width="2" fill="none"/>
   <path d="M33-47C28-56 10-48 8-58S-15-60-17-65" fill="none" stroke="#faeecb" stroke-linecap="round" opacity=".72" stroke-width="6"/>
  </g></svg>`
}
