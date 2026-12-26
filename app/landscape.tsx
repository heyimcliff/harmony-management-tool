// Inline SVG inherits the same color tokens as the board.
export function Landscape() {
  return (
    <div className="landscape" aria-hidden="true">
      <svg viewBox="0 0 1500 188" preserveAspectRatio="xMidYMid slice">
      <defs>
      <linearGradient id="sky" x1="0" x2="1" y1=".3" y2="0"><stop stopColor="var(--art-haze)"/><stop offset=".5" stopColor="var(--art-sky)"/><stop offset="1" stopColor="var(--art-horizon)"/></linearGradient>
      <linearGradient id="fade"><stop stopColor="var(--art-haze)"/><stop offset=".22" stopColor="var(--art-haze)"/><stop offset=".6" stopColor="var(--art-haze)" stopOpacity="0"/></linearGradient>
      <linearGradient id="hill" x2=".75" y2=".25"><stop stopColor="var(--art-slope)"/><stop offset="1" stopColor="var(--art-valley)"/></linearGradient>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".84" numOctaves="3" stitchTiles="stitch"/></filter>
      <g id="pine"><path d="M0 0 -6 1 -5.4 -2 -14 0 -9 -6 -12 -6 -6 -13 -11 -11 -6 -19 -9 -18 -4 -26 -7 -24 -2 -35 -4 -33 0 -49 4 -33 2 -34 7 -22 5 -23 10 -15 7 -16 12 -7 8 -9 15 1 2 -2 2 4 -1 5Z"/></g>
      <g id="grove"><use href="#pine" transform="translate(0 3) scale(.53 .85)"/><use href="#pine" transform="translate(12 1) scale(.68 1.1)"/><use href="#pine" transform="translate(20 4) scale(.45 .7)"/><use href="#pine" transform="translate(32 3) scale(.37 .65)"/></g>
      </defs>
      <path fill="url(#sky)" d="M0 0H1500V188H0Z"/>
      <circle cx="1137" cy="72" r="43" fill="var(--art-light)"/><circle cx="1137" cy="72" r="47" fill="none" stroke="var(--art-light)" opacity=".5"/>
      <g fill="var(--art-light)" opacity=".48"><path d="M713 80q30-3 42-8 13-7 27-4 24-24 52-3 16-5 30 7 33 0 47 8Z"/><path d="M1168 63q18-4 37-6 9-11 28-9 32-27 58 2 10-5 27 4l39 9Z"/><path d="M990 30q10-5 20-4 18-19 41-4 9-2 15 3l25 5Z"/></g>
      <g stroke="var(--art-forest)" strokeWidth="2" fill="none" strokeLinecap="round"><path d="M909 48q7-2 12 4 4-8 12-9M949 35q6-2 10 3 3-6 9-6M963 61q5-3 8 1 4-5 8-5"/></g>
      <path fill="var(--art-ridge)" d="M439 165 640 121 687 125 739 106 782 111 848 90 885 94 965 65 994 77 1022 68 1102 97 1140 89 1187 93 1267 59 1291 67 1360 33 1391 51 1441 46 1500 22V188H439Z"/>
      <path fill="var(--art-mid)" d="M701 159Q851 126 926 99T1109 116Q1170 111 1240 84T1343 83L1480 28 1500 31V188H701Z"/>
      <path fill="var(--art-shade)" d="M840 169Q908 137 997 122T1135 129Q1206 139 1263 109T1380 61L1500 85V188H840Z"/>
      <path fill="url(#hill)" d="M320 188Q518 134 709 118T1001 135Q1122 158 1195 133T1380 99L1500 188Z"/>
      <path fill="var(--art-river)" d="M1051 143Q1149 148 1113 154T1084 166Q1085 169 1136 188H1210Q1150 176 1112 168T1124 156Q1175 147 1051 143Z"/>
      <g fill="var(--art-pine)"><use href="#grove" transform="translate(830,142) scale(.7)"/><use href="#grove" transform="translate(868,143) scale(.45)"/><use href="#grove" transform="translate(1271 117) scale(.6)"/><use href="#grove" transform="translate(1237 128) scale(.42)"/></g>
      <path fill="var(--art-near)" d="M520 188Q745 114 914 139T1100 188Z"/>
      <path fill="var(--art-pine)" d="M1104 188Q1174 156 1266 128T1500 66V188Z"/>
      <g fill="var(--art-forest)"><use href="#grove" transform="translate(1322 143) scale(.7)"/><use href="#grove" transform="translate(1361 129) scale(1.2 1.45)"/><use href="#grove" transform="translate(1413 112) scale(1.3 1.6)"/><use href="#grove" transform="translate(1464 108) scale(1.8 2.4)"/><path d="M1171 188Q1350 141 1417 104T1500 83V188Z"/></g>
      <path fill="var(--art-hill)" d="M690 188Q813 153 902 159T1058 188Z"/>
      <g fill="var(--art-hill)"><use href="#grove" transform="translate(905 176) scale(.8 1.1)"/><use href="#grove" transform="translate(943 181) scale(.6)"/></g>
      <g fill="var(--art-foreground)"><use href="#grove" transform="translate(1382 174) scale(1.2 1.4)"/><use href="#grove" transform="translate(1430 167) scale(1.7 2.0)"/><use href="#grove" transform="translate(1490 150) scale(1.6 2.3)"/><path d="M1272 188Q1380 178 1500 137V188Z"/></g>
      <path fill="url(#fade)" d="M0 0H1500V188H0Z"/><path filter="url(#grain)" opacity=".065" d="M0 0H1500V188H0Z"/>
      </svg>
    </div>
  )
}
