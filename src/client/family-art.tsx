import { yes } from '../translation.ts'
import { storyCopy } from './story-copy.ts'
import { htmlLang, type Language } from '../languages.ts'

// Portraits share the same coordinates in the windows and in the conversation.
function Daughter() {
  return <g>
    <path fill="#292d2a" d="M75 98C48 83 63 50 90 54c8-21 41-24 53-6 35 11 46 45 31 89l-5 46-89 34c-42-13-52-42-36-70 12-21 13-39 31-49Z"/>
    <path fill="#1c2423" d="M76 106c-3 54-33 68-18 88l46-12 19-55Z"/>
    <path fill="#1d2826" d="M88 86C42 95 74 48 50 56c22-15 20 14 38 12M69 112c-5 40-45 38-35 73-17-28 22-35 24-68Z"/>
    <path d="M62 92q-8-30 22-29m-36 105q0-10 11-25t12-32m2-38q6-10 18-8" stroke="#555449" strokeWidth="2" fill="none"/>
    <path fill="#bf623c" d="m105 125-3 48-26 17 45 44 40-44-24-18-1-39Z"/>
    <path fill="#934529" d="M108 136q14 24 31 41l-2-43Z"/>
    <path fill="#c24d36" d="M103 168C61 190 39 184 31 237l-8 73h191l-10-72c-4-36-27-47-62-63-1 36-31 24-39-7Z"/>
    <path fill="#e76945" d="M95 172C72 189 36 187 31 232l-9 77h124l-6-99c-27-3-41-27-45-38Z"/>
    <path fill="none" stroke="#f8b46a" strokeWidth="3" d="M97 172q19 49 46 31 6-7 4-26M127 207l4 49"/>
    <path fill="none" stroke="#84362a" strokeWidth="2" d="M59 201q31 7 26 75m102-71q-14 18-10 44"/>
    <g fill="#fbbe77">
      {[ [61,214], [48,239], [66,265], [101,222], [110,256], [158,219], [180,237], [99,290], [164,271] ].map(([x,y]) =>
        <g transform={'translate(' + x + ' ' + y + ')'} key={x}>
          <path d="M0 0q-7-8-3-11 5 1 3 11m0 0Q1-10 7-8 8-4 0 0M-1 0q-7-2-7-6 4-2 7 6"/>
          <circle cy="3" r="1.6"/>
        </g>)}
    </g>
    <path d="M107 157q11 41 35 41" stroke="#f4b144" strokeWidth="2" fill="none"/>
    <g transform="rotate(12 128 112)">
      <path fill="#de8655" d="M107 67c19-20 61-14 66 24l2 23 9 14-10 6c-2 22-15 37-32 32-25-6-42-27-45-51Z"/>
      <path fill="#c36843" d="M107 91q-1 45 25 61-26-8-37-34Z"/>
      <path fill="#272b27" d="M95 135C72 114 68 92 78 67c16-37 85-43 97 15-7-12-15-15-29-15-4 18-21 32-36 35l-1 19Z"/>
      <path fill="none" d="M91 80q11-36 52-32m-45 41q26-6 40-30" stroke="#504d3f" strokeWidth="2"/>
      <path fill="#dd8254" d="M109 115c-7-24-27-15-17 4 4 9 14 12 19 7"/>
      <path fill="none" stroke="#a3502f" strokeWidth="2.5" d="M96 113q7-8 9 6"/>
      <circle cx="104" cy="127" r="3" fill="#ffd78d"/>
      <path fill="none" stroke="#ffc764" strokeWidth="3.6" d="M103 128c17 20-10 29-9 9q0-6 6-9"/>
      <path fill="#312921" d="M130 106q7-12 21-4-13-1-21 4m34-6q7-6 11 3-5-2-11-3"/>
      <path fill="none" stroke="#382c24" strokeWidth="2.6" d="M133 113q7 6 15-1m18-1q4 4 8-1"/>
      <path fill="none" stroke="#a04e34" strokeWidth="2" d="m159 113 5 13-6 2"/>
      <circle cx="158" cy="102" r="2.8" fill="#973329"/>
      <ellipse cx="139" cy="129" rx="10" ry="5" fill="#c75a3a" opacity=".55"/>
      <path d="M147 139q7 6 17-1-6 15-17 1Z" fill="#8d3525"/>
      <path d="M146 138q7 5 17 0" stroke="#fff0d6" strokeWidth="2" fill="none"/>
    </g>
    <path fill="#b45436" d="m179 281 2-34 5-27q5-14 9-2l1 11 23-3-6 35-10 43Z"/>
    <g transform="rotate(14 203 223)">
      <rect x="181" y="187" width="38" height="72" rx="6" fill="#132e2b"/>
      <rect x="185" y="187" width="37" height="72" rx="6" fill="#34544c"/>
      <rect x="208" y="192" width="9" height="16" rx="4" fill="#183632"/>
      <circle cx="212.5" cy="197" r="2.4" fill="#809481"/>
    </g>
    <path d="M209 253c8 0 11-8 10-16l3-10c-1-6-5-4-8 3l-9 13Z" fill="#de8655"/>
    <path fill="#a14730" d="M32 260q-17 49 24 52h55l59-47-17-18-45 25Z"/>
    <path fill="#de8655" d="M42 267q0 33 20 38c36 10 69-19 100-36l22-7c12-5 20-25 16-27-3-2-6 5-10 7 9-13 1-13-2-10l12-13c4-7-3-9-7-5l-24 22 5-17q0-11-7-3l-14 27c-26 10-49 21-68 20l-3-11Z"/>
    <path fill="none" d="m188 232-10 12m12-2-7 8m-98 13-17-1" stroke="#b0603b" strokeWidth="1.8"/>
    <path d="M36 230q17 19 51 14l1 24q-27 16-62 0Z" fill="#e66a45"/>
    <path fill="none" stroke="#ffd076" strokeWidth="3.4" d="M28 260q20 11 59 1m52-13q-4 16 13 28m-4-32q-2 13 13 26"/>
  </g>
}

function Father() {
  return <g transform="translate(250 0) scale(-1 1)">
    <path d="M105 144v38l-28 16 69 42 17-44-24-18-1-34Z" fill="#ac5534"/>
    <path d="m105 147 34 39v-46Z" fill="#843c29"/>
    <path fill="#135449" d="M98 169c-30 20-54 12-68 52l-12 89h205l-11-49c-11-63-32-66-67-82l4 35Z"/>
    <path fill="#247869" d="m93 174-49 24q35 0 45 51l-4 62h65l-3-89-29-24Zm62 28 9 106h36l-6-97-32-26Z"/>
    <path d="m93 166-20 15 40 45 20-14-21-23ZM143 174l7 41 11-12-1-17Z" fill="#4b9381"/>
    <path d="m91 180 38 33m20 3 7 65m-86-57-12 28" stroke="#0f4a40" strokeWidth="2" fill="none"/>
    <circle cx="156" cy="229" r="2.8" fill="#c5cca3"/>
    <g transform="rotate(13 127 103)">
      <path d="M76 114C63 66 92 32 133 39c35 4 49 25 47 69l11 17-11 6c-2 36-11 52-40 43l-40-27Z" fill="#ce774b"/>
      <path fill="#ab5736" d="M103 95c-1 20 3 53 38 79l-38-9-23-41Z"/>
      <path fill="#484942" d="M85 136C64 123 47 90 63 61c12-23 39-27 59-26 32-16 71 15 58 38-5-12-19-15-29-9-21 13-36-3-42 24l3 30-10 4Z"/>
      <path fill="#afb2a3" d="M61 97q-7-7-7-31l7 6c-1-23 23-47 50-43l-7-7c21 0 51 1 66 13q19 13 12 34c-8-13-17-12-29-8-19 8-38-5-46 13-6 14 5 29-2 42l-8-5Q79 90 75 112Z"/>
      <path fill="#e1d7bd" d="M65 65q10-34 53-30l-5-9c32 0 64 8 68 35-14-18-34-6-50-7-32-3-40-6-66 11Z"/>
      <path d="M68 76q4-10 20-15m37-22q30 0 41 7m-85 2q22-10 31-6M69 91q-5-13 13-19" stroke="#858e80" strokeWidth="2" fill="none"/>
      <path d="M106 117c-3-21-32-24-25-3 2 9 14 19 23 13" fill="#d27d50"/>
      <path d="M89 113q3-8 11 5" stroke="#95422a" strokeWidth="2" fill="none"/>
      <path d="M131 96q6-13 23-6l1 5q-13-5-24 1m38-7q8-6 12 4l-3 2-10-2Z" fill="#555047"/>
      <path stroke="#4a3023" strokeWidth="2.8" fill="none" d="M137 110q6 6 14-1m22 0q5 4 8-2"/>
      <path d="m163 106 6 18-7 2" stroke="#964428" strokeWidth="2" fill="none"/>
      <path d="M103 99l25 6m2-3q13-4 29 0c3 22-23 31-29 9Zm29 4q5-5 10 0m0-5q9-3 19-1c2 23-17 25-19 9Z" stroke="#23312d" strokeWidth="3.2" fill="none"/>
      <path d="M136 143q20 12 37 1-20 21-37-1" fill="#7d3627"/>
      <path d="M141 145q15 8 27 0" fill="none" stroke="#fff1d6" strokeWidth="3"/>
      <path d="M127 146q12-23 34-15 15-7 22 15-13-4-22-6-19 8-34 6Z" fill="#49423a"/>
      <path d="M125 143q12-21 36-12 16-6 22 12-9-9-22-8-12-3-36 8Z" fill="#999688"/>
      <path d="M117 136q2 7 7 10m-4-13q4 7 7 7m11-57q7-3 14-2" fill="none" stroke="#a45939" strokeWidth="1.7"/>
    </g>
    <path d="M162 309q-7-47 3-75l11-16c9-4 5 13 5 13l39 9-2 61Z" fill="#a75131"/>
    <g transform="rotate(17 200 220)">
      <rect x="178" y="184" width="43" height="79" rx="7" fill="#142c2b"/>
      <rect x="182" y="184" width="42" height="79" rx="7" fill="#34433f"/>
      <rect x="207" y="189" width="12" height="19" rx="5" fill="#162b29"/>
      <circle cx="213" cy="195" r="3" fill="#62726a"/>
    </g>
    <path d="M187 309q-1-30-12-47l-11-27c-3-7 3-9 9-1l8 14 4-26c1-6 9-5 10 2l1 13 2-13q2-8 9-2l1 15q6-18 11-6l-1 14c7-7 11-4 9 5l-13 35-1 26Z" fill="#d17b50"/>
    <path stroke="#9e482d" fill="none" strokeWidth="2" d="M196 237v12m12-12-1 12m11-4-3 9"/>
    <path fill="#196253" d="M48 206C18 225 31 244 8 297l2 14h98l-8-46-16-7Z"/>
    <path d="M82 287c30-6 48-21 59-28 8-11 12-18 16-20l26-17c7-4 11 2 6 7l-15 14-6 17-14 11c-10 12-28 27-36 41l-43-2Z" fill="#cf784b"/>
    <path d="M33 273q22-7 51-29l22 30q-6 7-5 10l-5 7q0 8 5 20H30Z" fill="#398673"/>
    <path d="m43 276 26-8m34 12-12 10" stroke="#16594d" fill="none" strokeWidth="2"/>
    <path d="m127 267 17 17" stroke="#382f27" strokeWidth="9"/>
    <circle cx="134" cy="275" r="9" fill="#d2ad6a"/>
    <circle cx="134" cy="275" r="6.5" fill="#fae4b8"/>
    <path d="M134 270v6l4 2" fill="none" stroke="#574d36" strokeWidth="1.4"/>
  </g>
}

export function Portrait({ father = false }: { father?: boolean }) {
  return <svg className="portrait" viewBox="35 15 185 185" aria-hidden="true">
    <path fill={father ? '#dfebd9' : '#f9deb6'} d="M35 15h185v185H35z"/>
    {father ? <Father/> : <Daughter/>}
  </svg>
}

function Plant() {
  return <g>
    <path fill="#3b7860" d="M43 86Q37 39 4 42q2 27 39 44M46 74Q68 41 87 52 77 73 46 74M44 56Q16 38 22 9q25 5 22 47Z"/>
    <path fill="#13574b" d="M44 81q3-21-1-25Q33 14 54 0q20 15-8 55 2 16-2 26m3-24q14-32 36-39-2 24-36 39ZM4 64q26 0 39 24Q9 87 4 64"/>
    <path fill="none" stroke="#9ba36a" strokeWidth="1.4" d="M45 94Q41 69 54 13m-12 65Q23 54 13 49m33 33q16-19 30-24m-32 2L32 25"/>
    <path fill="#bc6440" d="M22 85h45l-8 36H31Z"/>
    <path fill="#e39660" d="M17 81h54v9H17Zm15 11h33l-6 28H43Z"/>
    <path d="m34 100 7 9 6-9 6 9 7-9" stroke="#ffdc92" strokeWidth="2" fill="none"/>
  </g>
}

function Home({ father = false }: { father?: boolean }) {
  const id = father ? 'appa-window' : 'daughter-window'
  return <g>
    <defs><clipPath id={id}><path d="M0 309V125a125 125 0 0 1 250 0v184Z"/></clipPath></defs>
    <g clipPath={'url(#' + id + ')'}>
      <path d="M0 0h250v309H0z" fill={father ? '#d7e4cd' : '#f5d2a0'}/>
      {father ? <>
        <path d="M0 0h95v218H0z" fill="#f4dfb5"/>
        <path d="M0 185V91q13-23 24 11 24-54 35 23 19-14 30 6v60" fill="#adc59d"/>
        <path d="m0 156 35-26 60 39v55H0Z" fill="#efe8cc"/>
        <path d="m0 147 35-26 60 34v12l-60-35-35 26Z" fill="#bc6044"/>
        <path d="M80 0h9v200h-9ZM29 0h4v138h-4ZM0 81h83v4H0Z" fill="#faebca"/>
        <path fill="#99b49c" d="M185 77h61v91h-61Z"/>
        <path fill="#fbebcd" d="M190 82h51v80h-51Z"/>
        <path d="M206 149q31-14 21-43m-5 26q-20-7-14-22 11 1 14 22m-16 14q-15-11-5-20 8 4 5 20m15-21q-9-16 8-27" fill="#77967a" stroke="#77967a" strokeWidth="2"/>
        <path d="M0 220q69-28 169-10 69-56 86 0v103H0Z" fill="#9c623c"/>
        <path d="M190 220q45-45 55-4v88h-57Z" fill="#cd9b59"/>
        <path d="M195 231l45-23m-45 39 48-24m-48 40 48-24m-48 40 48-24m-48 40 48-24" stroke="#ae7a41" strokeWidth="3" fill="none"/>
        <Father/>
      </> : <>
        <path fill="#f9dfac" d="M154 0h96v235h-96z"/>
        <circle cx="211" cy="90" r="23" fill="#fff3cc"/>
        <path d="M175 186q1-38 29-41 13-38 20-24 16-31 30-29v132h-82Z" fill="#acb780"/>
        <path d="M140 187v-32l66-22 54 50v37h-97Z" fill="#f7e7be"/>
        <path d="m140 161 66-36 52 37v12l-52-35-66 34Z" fill="#b95838"/>
        <path d="M175 0v195m55-191v185m-60-72h90" fill="none" stroke="#fff1ce" strokeWidth="6"/>
        <path fill="#d9915e" d="M0 0h57v177L0 216Z"/>
        <path d="M14 23v141M26 16v124M40 15v96" stroke="#edb174" strokeWidth="5"/>
        <path d="M0 152q12-24 26-15T71 152v91H0Z" fill="#e8b374"/>
        <Daughter/>
      </>}
    </g>
    <path d="M-7 309V125a132 132 0 0 1 264 0v184" stroke={father ? '#97b39c' : '#e5b07c'} strokeWidth="1.5" fill="none"/>
    <path d="M-9 309h269" stroke="#754637" strokeWidth="6"/>
    <path d="M-17 306h286" stroke="#b87248" strokeWidth="7" strokeLinecap="round"/>
    <g transform={father ? 'translate(297 183) scale(-1 1)' : 'translate(-48 207) scale(.8)'}><Plant/></g>
    {father && <g>
      <path d="M4 269h33l-5 34H10Z" fill="#cd924a"/>
      <path d="M9 271h12l1 31H14Z" fill="#f8c670"/>
      <path d="M3 270h35M0 301h41" stroke="#946139" strokeWidth="4" strokeLinecap="round"/>
      <path d="M15 262c6-11-6-13 1-22m8 20c6-8-5-12 1-19" stroke="#fff1d1" strokeWidth="2" fill="none"/>
    </g>}
  </g>
}

export function FamilyArt({ locale, label }: { locale: Language; label: string }) {
  const { sunday, monday } = storyCopy[locale]
  const first = sunday + '?'
  const second = (locale === 'en-IN' ? 'Or ' : '') + monday + '?'
  const answer = yes[locale] + '…'
  return <svg className="family-art" viewBox="0 0 650 550" role="img" aria-label={label} lang={htmlLang(locale)}>
    <g transform="translate(53 24)"><Home/></g>
    <g transform="translate(352 207)"><Home father/></g>
    <g fill="none" stroke="#c75a3a" strokeWidth="3" strokeLinecap="round">
      <path className="story-line" pathLength="1" d="M327 121C297 146 352 178 321 237c-33 54 49 54 13 6s-14 68-10 97c8 53-89 12-99 71"/>
      <circle cx="327" cy="121" r="5" fill="#c75a3a"/>
      <circle cx="225" cy="411" r="5" fill="#c75a3a"/>
      <path d="m535 48 9-18m2 28 22-9M86 460l-19 6m28 5-13 17"/>
    </g>
    <g textAnchor="middle" fill="#154538" fontSize={locale === 'en-IN' ? '29' : '26'} fontWeight="600">
      <path d="M372 34h117a33 33 0 0 1 0 66H380l-31 12 6-21c-25-16-15-57 17-57Z" stroke="#c75a3a" strokeWidth="2.6" fill="#fffcf5"/>
      <text x="431" y="76" fontSize={locale === 'ta-IN' ? 18 : undefined}>{first}</text>
      <path d="M438 115h131a30 30 0 0 1 0 60H448l-32 10 5-16c-25-17-12-54 17-54Z" fill="#f4e4cd"/>
      <text x="504" y="154" fontSize={locale === 'en-IN' ? '26' : locale === 'ta-IN' ? '18' : '24'}>{second}</text>
      <path d="M145 405h117a35 35 0 0 1 28 56l7 22-32-9H145a34.5 34.5 0 1 1 0-69Z" fill="#075947"/>
      <text x="203" y="449" fill="#fffdf6">{answer}</text>
    </g>
  </svg>
}
