/*
    Sljedeći sadržaj u potpunosti je generiran AI alatom.
    AI alat je korišten za generiranje ikona za prikaz vremena i opisa istih.
*/

export default function getWeatherDescription(code) {
    const weather = {
        0: { icon: `<svg version="1.1"
                    id="sunny"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 297 297"
                    xml:space="preserve">

                <g>
                    <!-- Sunčeve zrake -->
                    <path fill="#E5A93D" d="
                    M148.5,0
                    c-5.523,0-10,4.477-10,10v30
                    c0,5.523,4.477,10,10,10
                    s10-4.477,10-10V10
                    C158.5,4.477,154.023,0,148.5,0z"/>

                    <path fill="#E5A93D" d="
                    M148.5,247
                    c-5.523,0-10,4.477-10,10v30
                    c0,5.523,4.477,10,10,10
                    s10-4.477,10-10v-30
                    C158.5,251.477,154.023,247,148.5,247z"/>

                    <path fill="#E5A93D" d="
                    M287,138.5h-30
                    c-5.523,0-10,4.477-10,10
                    s4.477,10,10,10h30
                    c5.523,0,10-4.477,10-10
                    S292.523,138.5,287,138.5z"/>

                    <path fill="#E5A93D" d="
                    M40,138.5H10
                    c-5.523,0-10,4.477-10,10
                    s4.477,10,10,10h30
                    c5.523,0,10-4.477,10-10
                    S45.523,138.5,40,138.5z"/>

                    <!-- Dijagonalne zrake -->
                    <path fill="#E5A93D" d="
                    M55.5,41.5c-3.9-3.9-10.2-3.9-14.1,0
                    s-3.9,10.2,0,14.1l21.2,21.2
                    c3.9,3.9,10.2,3.9,14.1,0
                    s3.9-10.2,0-14.1L55.5,41.5z"/>

                    <path fill="#E5A93D" d="
                    M241.5,227.5c-3.9-3.9-10.2-3.9-14.1,0
                    s-3.9,10.2,0,14.1l21.2,21.2
                    c3.9,3.9,10.2,3.9,14.1,0
                    s3.9-10.2,0-14.1L241.5,227.5z"/>

                    <path fill="#E5A93D" d="
                    M241.5,69.8l21.2-21.2
                    c3.9-3.9,3.9-10.2,0-14.1
                    s-10.2-3.9-14.1,0l-21.2,21.2
                    c-3.9,3.9-3.9,10.2,0,14.1
                    S237.6,73.7,241.5,69.8z"/>

                    <path fill="#E5A93D" d="
                    M55.5,255.8l21.2-21.2
                    c3.9-3.9,3.9-10.2,0-14.1
                    s-10.2-3.9-14.1,0l-21.2,21.2
                    c-3.9,3.9-3.9,10.2,0,14.1
                    S51.6,259.7,55.5,255.8z"/>

                    <!-- Sunčev disk -->
                    <circle fill="#F5C451" cx="148.5" cy="148.5" r="72"/>

                    <!-- Unutarnji naglasak -->
                    <path fill="#E5A93D" d="
                    M148.5,76.5
                    c39.8,0,72,32.2,72,72
                    s-32.2,72-72,72
                    c-39.8,0-72-32.2-72-72
                    S108.7,76.5,148.5,76.5z"/>
                </g>
                </svg>
                `, description: "Vedro" },
        1: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Sunce -->
      <circle fill="#F5C451" cx="105" cy="105" r="52"/>
      <g fill="#E5A93D">
        <path d="M105 30v-15 M105 195v-15 M30 105H15 M195 105h-15
          M52 52L41 41 M158 158l-11-11 M158 52l11-11 M52 158l-11 11"
          stroke="#E5A93D" stroke-width="10" stroke-linecap="round"/>
      </g>
      <!-- Oblak -->
      <path fill="#8BA6A3" d="
        M77 224
        C57 224 42 209 42 190
        C42 172 56 157 74 156
        C80 125 107 105 137 110
        C159 113 176 129 182 150
        C207 145 231 164 231 189
        C231 208 216 224 196 224Z"/>
    </svg>`, description: "Pretežno vedro" },
        2: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Sunce -->
      <circle fill="#F5C451" cx="105" cy="105" r="52"/>
      <g stroke="#E5A93D" stroke-width="10" stroke-linecap="round">
        <path d="M105 30v-15 M105 195v-15 M30 105H15 M195 105h-15
          M52 52L41 41 M158 158l-11-11 M158 52l11-11"/>
      </g>
      <!-- Stražnji oblak -->
      <path fill="#AFC0BD" d="
        M65 223
        C45 223 32 208 32 190
        C32 172 47 157 65 157
        C70 129 94 111 120 114
        C143 116 160 133 165 154
        C188 151 207 169 207 190
        C207 208 193 223 175 223Z"/>
      <!-- Prednji oblak -->
      <path fill="#708C89" d="
        M119 254
        C97 254 80 238 80 217
        C80 197 96 181 116 181
        C123 153 148 135 176 139
        C199 142 216 159 221 181
        C244 178 264 196 264 218
        C264 238 248 254 228 254Z"/>
    </svg>`, description: "Djelomično oblačno" },
        3: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M72 151
        C51 151 36 135 36 115
        C36 96 52 80 72 80
        C79 50 106 31 136 35
        C160 38 178 56 183 79
        C207 76 228 95 228 118
        C228 137 213 151 193 151Z"/>
      <!-- Donji oblak -->
      <path fill="#708C89" d="
        M65 233
        C43 233 27 216 27 195
        C27 174 44 157 65 157
        C73 128 99 110 128 114
        C152 117 170 135 175 158
        C201 153 224 173 224 198
        C224 218 208 233 187 233Z"/>
      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M119 265
        C99 265 84 250 84 231
        C84 212 99 197 118 197
        C124 171 147 155 173 158
        C195 161 211 177 216 198
        C239 194 260 211 260 233
        C260 251 245 265 226 265Z"/>
    </svg>`, description: "Oblačno" },
        45: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji sloj magle -->
      <path fill="#AFC0BD" d="
        M45 85
        C45 75 53 67 63 67
        H234
        C244 67 252 75 252 85
        C252 95 244 103 234 103
        H63
        C53 103 45 95 45 85Z"/>

      <!-- Srednji sloj magle -->
      <path fill="#708C89" d="
        M20 145
        C20 135 28 127 38 127
        H259
        C269 127 277 135 277 145
        C277 155 269 163 259 163
        H38
        C28 163 20 155 20 145Z"/>

      <!-- Donji sloj magle -->
      <path fill="#546F6E" d="
        M45 205
        C45 195 53 187 63 187
        H234
        C244 187 252 195 252 205
        C252 215 244 223 234 223
        H63
        C53 223 45 215 45 205Z"/>

    </svg>`, description: "Magla" },
        48: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji sloj magle -->
      <path fill="#AFC0BD" d="
        M45 85
        C45 75 53 67 63 67
        H234
        C244 67 252 75 252 85
        C252 95 244 103 234 103
        H63
        C53 103 45 95 45 85Z"/>

      <!-- Srednji sloj magle -->
      <path fill="#708C89" d="
        M20 145
        C20 135 28 127 38 127
        H259
        C269 127 277 135 277 145
        C277 155 269 163 259 163
        H38
        C28 163 20 155 20 145Z"/>

      <!-- Donji sloj magle -->
      <path fill="#546F6E" d="
        M45 205
        C45 195 53 187 63 187
        H234
        C244 187 252 195 252 205
        C252 215 244 223 234 223
        H63
        C53 223 45 215 45 205Z"/>

      <!-- Ledeni kristali -->
      <g fill="#D9EDF0" stroke="#D9EDF0"
         stroke-width="4" stroke-linecap="round">

        <!-- Lijevi kristal -->
        <path d="
          M80 235 V275
          M63 245 L97 265
          M97 245 L63 265"/>

        <!-- Srednji kristal -->
        <path d="
          M148 235 V275
          M131 245 L165 265
          M165 245 L131 265"/>

        <!-- Desni kristal -->
        <path d="
          M216 235 V275
          M199 245 L233 265
          M233 245 L199 265"/>

      </g>

    </svg>`, description: "Inje i magla" },
        51: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Oblak -->
      <path fill="#AFC0BD" d="
        M55 168
        C35 168 20 153 20 134
        C20 115 35 100 54 100
        C60 71 85 52 114 56
        C137 59 154 76 159 99
        C183 95 205 114 205 138
        C205 155 191 168 173 168Z"/>

      <path fill="#546F6E" d="
        M93 207
        C72 207 56 190 56 170
        C56 150 72 134 92 134
        C99 106 124 88 152 92
        C175 95 193 112 198 135
        C223 131 245 150 245 175
        C245 193 230 207 211 207Z"/>

      <!-- Slaba rosulja -->
      <g fill="#72AFC5">
        <path d="M75 232 C75 232 66 247 66 253 A9 9 0 0 0 84 253 C84 247 75 232 75 232Z"/>
        <path d="M145 232 C145 232 136 247 136 253 A9 9 0 0 0 154 253 C154 247 145 232 145 232Z"/>
        <path d="M215 232 C215 232 206 247 206 253 A9 9 0 0 0 224 253 C224 247 215 232 215 232Z"/>
      </g>
    </svg>`, description: "Slaba rosulja" },
        53: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Stražnji oblak -->
      <path fill="#AFC0BD" d="
        M55 148
        C35 148 20 133 20 114
        C20 95 35 80 54 80
        C60 51 85 32 114 36
        C137 39 154 56 159 79
        C183 75 205 94 205 118
        C205 135 191 148 173 148Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 190
        C72 190 56 173 56 153
        C56 133 72 117 92 117
        C99 89 124 71 152 75
        C175 78 193 95 198 118
        C223 114 245 133 245 158
        C245 176 230 190 211 190Z"/>

      <!-- Umjerena rosulja -->
      <g fill="#4D99B5">
        <path d="M45 215 C45 215 36 230 36 236 A9 9 0 0 0 54 236 C54 230 45 215 45 215Z"/>
        <path d="M95 215 C95 215 86 230 86 236 A9 9 0 0 0 104 236 C104 230 95 215 95 215Z"/>
        <path d="M145 215 C145 215 136 230 136 236 A9 9 0 0 0 154 236 C154 230 145 215 145 215Z"/>
        <path d="M195 215 C195 215 186 230 186 236 A9 9 0 0 0 204 236 C204 230 195 215 195 215Z"/>
        <path d="M245 215 C245 215 236 230 236 236 A9 9 0 0 0 254 236 C254 230 245 215 245 215Z"/>
      </g>
    </svg>`, description: "Umjerena rosulja" },
        55: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Oblak -->
      <path fill="#AFC0BD" d="
        M55 155
        C35 155 20 140 20 121
        C20 102 35 87 54 87
        C60 58 85 39 114 43
        C137 46 154 63 159 86
        C183 82 205 101 205 125
        C205 142 191 155 173 155Z"/>
      <path fill="#546F6E" d="
        M93 193
        C72 193 56 176 56 156
        C56 136 72 120 92 120
        C99 92 124 74 152 78
        C175 81 193 98 198 121
        C223 117 245 136 245 161
        C245 179 230 193 211 193Z"/>

      <!-- Gusta rosulja -->
      <g fill="#4D99B5">
        <path d="M45 211 Q45 207 49 213 L53 225 A8 8 0 1 1 37 225Z"/>
        <path d="M85 211 Q85 207 89 213 L93 225 A8 8 0 1 1 77 225Z"/>
        <path d="M125 211 Q125 207 129 213 L133 225 A8 8 0 1 1 117 225Z"/>
        <path d="M165 211 Q165 207 169 213 L173 225 A8 8 0 1 1 157 225Z"/>
        <path d="M205 211 Q205 207 209 213 L213 225 A8 8 0 1 1 197 225Z"/>
        <path d="M65 245 Q65 241 69 247 L73 259 A8 8 0 1 1 57 259Z"/>
        <path d="M105 245 Q105 241 109 247 L113 259 A8 8 0 1 1 97 259Z"/>
        <path d="M145 245 Q145 241 149 247 L153 259 A8 8 0 1 1 137 259Z"/>
        <path d="M185 245 Q185 241 189 247 L193 259 A8 8 0 1 1 177 259Z"/>
        <path d="M225 245 Q225 241 229 247 L233 259 A8 8 0 1 1 217 259Z"/>
      </g>
    </svg>`, description: "Gusta rosulja" },
        56: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Oblak -->
      <path fill="#AFC0BD" d="
        M55 155
        C35 155 20 140 20 121
        C20 102 35 87 54 87
        C60 58 85 39 114 43
        C137 46 154 63 159 86
        C183 82 205 101 205 125
        C205 142 191 155 173 155Z"/>
      <path fill="#546F6E" d="
        M93 193
        C72 193 56 176 56 156
        C56 136 72 120 92 120
        C99 92 124 74 152 78
        C175 81 193 98 198 121
        C223 117 245 136 245 161
        C245 179 230 193 211 193Z"/>

      <!-- Slaba ledena rosulja -->
      <g fill="#72AFC5">
        <path d="M75 216 Q75 212 79 218 L83 230 A8 8 0 1 1 67 230Z"/>
        <path d="M215 216 Q215 212 219 218 L223 230 A8 8 0 1 1 207 230Z"/>
      </g>

      <!-- Ledeni kristali -->
      <g stroke="#D9EDF0" stroke-width="4" stroke-linecap="round">
        <path d="M125 218v30 M112 225l26 16 M138 225l-26 16"/>
        <path d="M175 218v30 M162 225l26 16 M188 225l-26 16"/>
      </g>
    </svg>`, description: "Slaba ledena rosulja" },
        57: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Oblak -->
      <path fill="#AFC0BD" d="
        M55 145
        C35 145 20 130 20 111
        C20 92 35 77 54 77
        C60 48 85 29 114 33
        C137 36 154 53 159 76
        C183 72 205 91 205 115
        C205 132 191 145 173 145Z"/>
      <path fill="#546F6E" d="
        M93 183
        C72 183 56 166 56 146
        C56 126 72 110 92 110
        C99 82 124 64 152 68
        C175 71 193 88 198 111
        C223 107 245 126 245 151
        C245 169 230 183 211 183Z"/>

      <!-- Jake ledene rosulje -->
      <g fill="#4D99B5">
        <path d="M40 204 Q40 200 44 206 L48 218 A8 8 0 1 1 32 218Z"/>
        <path d="M90 204 Q90 200 94 206 L98 218 A8 8 0 1 1 82 218Z"/>
        <path d="M140 204 Q140 200 144 206 L148 218 A8 8 0 1 1 132 218Z"/>
        <path d="M190 204 Q190 200 194 206 L198 218 A8 8 0 1 1 182 218Z"/>
        <path d="M240 204 Q240 200 244 206 L248 218 A8 8 0 1 1 232 218Z"/>
      </g>

      <!-- Ledeni kristali -->
      <g stroke="#D9EDF0" stroke-width="4" stroke-linecap="round">
        <path d="M65 235v30 M52 242l26 16 M78 242l-26 16"/>
        <path d="M115 235v30 M102 242l26 16 M128 242l-26 16"/>
        <path d="M165 235v30 M152 242l26 16 M178 242l-26 16"/>
        <path d="M215 235v30 M202 242l26 16 M228 242l-26 16"/>
      </g>
    </svg>`, description: "Jaka ledena rosulja" },
        61: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Oblak -->
      <path fill="#AFC0BD" d="
        M55 155
        C35 155 20 140 20 121
        C20 102 35 87 54 87
        C60 58 85 39 114 43
        C137 46 154 63 159 86
        C183 82 205 101 205 125
        C205 142 191 155 173 155Z"/>
      <path fill="#546F6E" d="
        M93 193
        C72 193 56 176 56 156
        C56 136 72 120 92 120
        C99 92 124 74 152 78
        C175 81 193 98 198 121
        C223 117 245 136 245 161
        C245 179 230 193 211 193Z"/>

      <!-- Slaba kiša -->
      <g fill="#4D99B5">
        <path d="M75 213 C75 213 62 234 62 242 A13 13 0 0 0 88 242 C88 234 75 213 75 213Z"/>
        <path d="M145 213 C145 213 132 234 132 242 A13 13 0 0 0 158 242 C158 234 145 213 145 213Z"/>
        <path d="M215 213 C215 213 202 234 202 242 A13 13 0 0 0 228 242 C228 234 215 213 215 213Z"/>
      </g>
    </svg>`, description: "Slaba kiša" },
        63: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Oblak -->
      <path fill="#AFC0BD" d="
        M55 145
        C35 145 20 130 20 111
        C20 92 35 77 54 77
        C60 48 85 29 114 33
        C137 36 154 53 159 76
        C183 72 205 91 205 115
        C205 132 191 145 173 145Z"/>
      <path fill="#546F6E" d="
        M93 183
        C72 183 56 166 56 146
        C56 126 72 110 92 110
        C99 82 124 64 152 68
        C175 71 193 88 198 111
        C223 107 245 126 245 151
        C245 169 230 183 211 183Z"/>

      <!-- Umjerena kiša -->
      <g fill="#4D99B5">
        <path d="M45 203 C45 203 32 224 32 232 A13 13 0 0 0 58 232 C58 224 45 203 45 203Z"/>
        <path d="M95 203 C95 203 82 224 82 232 A13 13 0 0 0 108 232 C108 224 95 203 95 203Z"/>
        <path d="M145 203 C145 203 132 224 132 232 A13 13 0 0 0 158 232 C158 224 145 203 145 203Z"/>
        <path d="M195 203 C195 203 182 224 182 232 A13 13 0 0 0 208 232 C208 224 195 203 195 203Z"/>
        <path d="M245 203 C245 203 232 224 232 232 A13 13 0 0 0 258 232 C258 224 245 203 245 203Z"/>
      </g>
    </svg>`, description: "Umjerena kiša" },
        65: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 145
        C35 145 20 130 20 111
        C20 92 35 77 54 77
        C60 48 85 29 114 33
        C137 36 154 53 159 76
        C183 72 205 91 205 115
        C205 132 191 145 173 145Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 183
        C72 183 56 166 56 146
        C56 126 72 110 92 110
        C99 82 124 64 152 68
        C175 71 193 88 198 111
        C223 107 245 126 245 151
        C245 169 230 183 211 183Z"/>

      <!-- Jaka kiša -->
      <g fill="#4D99B5">
        <path d="M35 198 C35 198 20 222 20 231 A15 15 0 0 0 50 231 C50 222 35 198 35 198Z"/>
        <path d="M90 198 C90 198 75 222 75 231 A15 15 0 0 0 105 231 C105 222 90 198 90 198Z"/>
        <path d="M145 198 C145 198 130 222 130 231 A15 15 0 0 0 160 231 C160 222 145 198 145 198Z"/>
        <path d="M200 198 C200 198 185 222 185 231 A15 15 0 0 0 215 231 C215 222 200 198 200 198Z"/>
        <path d="M255 198 C255 198 240 222 240 231 A15 15 0 0 0 270 231 C270 222 255 198 255 198Z"/>
      </g>
    </svg>`, description: "Jaka kiša" },
        66: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 145
        C35 145 20 130 20 111
        C20 92 35 77 54 77
        C60 48 85 29 114 33
        C137 36 154 53 159 76
        C183 72 205 91 205 115
        C205 132 191 145 173 145Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 183
        C72 183 56 166 56 146
        C56 126 72 110 92 110
        C99 82 124 64 152 68
        C175 71 193 88 198 111
        C223 107 245 126 245 151
        C245 169 230 183 211 183Z"/>

      <!-- Slaba ledena kiša -->
      <g fill="#72AFC5">
        <path d="M65 204 C65 204 52 225 52 233 A13 13 0 0 0 78 233 C78 225 65 204 65 204Z"/>
        <path d="M225 204 C225 204 212 225 212 233 A13 13 0 0 0 238 233 C238 225 225 204 225 204Z"/>
      </g>

      <!-- Ledeni kristali -->
      <g stroke="#D9EDF0" stroke-width="4" stroke-linecap="round">
        <path d="M120 205v35 M105 212l30 20 M135 212l-30 20"/>
        <path d="M175 205v35 M160 212l30 20 M190 212l-30 20"/>
      </g>
    </svg>`, description: "Slaba ledena kiša" },
        67: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 135
        C35 135 20 120 20 101
        C20 82 35 67 54 67
        C60 38 85 19 114 23
        C137 26 154 43 159 66
        C183 62 205 81 205 105
        C205 122 191 135 173 135Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 173
        C72 173 56 156 56 136
        C56 116 72 100 92 100
        C99 72 124 54 152 58
        C175 61 193 78 198 101
        C223 97 245 116 245 141
        C245 159 230 173 211 173Z"/>

      <!-- Jaka ledena kiša -->
      <g fill="#4D99B5">
        <path d="M30 192 C30 192 17 213 17 221 A13 13 0 0 0 43 221 C43 213 30 192 30 192Z"/>
        <path d="M85 192 C85 192 72 213 72 221 A13 13 0 0 0 98 221 C98 213 85 192 85 192Z"/>
        <path d="M140 192 C140 192 127 213 127 221 A13 13 0 0 0 153 221 C153 213 140 192 140 192Z"/>
        <path d="M195 192 C195 192 182 213 182 221 A13 13 0 0 0 208 221 C208 213 195 192 195 192Z"/>
        <path d="M250 192 C250 192 237 213 237 221 A13 13 0 0 0 263 221 C263 213 250 192 250 192Z"/>
      </g>

      <!-- Ledeni kristali -->
      <g stroke="#D9EDF0" stroke-width="4" stroke-linecap="round">
        <path d="M55 240v35 M40 247l30 20 M70 247l-30 20"/>
        <path d="M110 240v35 M95 247l30 20 M125 247l-30 20"/>
        <path d="M165 240v35 M150 247l30 20 M180 247l-30 20"/>
        <path d="M220 240v35 M205 247l30 20 M235 247l-30 20"/>
      </g>
    </svg>`, description: "Jaka ledena kiša" },
        71: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 145
        C35 145 20 130 20 111
        C20 92 35 77 54 77
        C60 48 85 29 114 33
        C137 36 154 53 159 76
        C183 72 205 91 205 115
        C205 132 191 145 173 145Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 183
        C72 183 56 166 56 146
        C56 126 72 110 92 110
        C99 82 124 64 152 68
        C175 71 193 88 198 111
        C223 107 245 126 245 151
        C245 169 230 183 211 183Z"/>

      <!-- Slab snijeg -->
      <g stroke="#D9EDF0" stroke-width="4"
         stroke-linecap="round" fill="none">

        <!-- Lijeva pahuljica -->
        <path d="M65 207v35 M50 216l30 17 M80 216l-30 17"/>

        <!-- Srednja pahuljica -->
        <path d="M145 207v35 M130 216l30 17 M160 216l-30 17"/>

        <!-- Desna pahuljica -->
        <path d="M225 207v35 M210 216l30 17 M240 216l-30 17"/>

      </g>
    </svg>`, description: "Slab snijeg" },
        73: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 135
        C35 135 20 120 20 101
        C20 82 35 67 54 67
        C60 38 85 19 114 23
        C137 26 154 43 159 66
        C183 62 205 81 205 105
        C205 122 191 135 173 135Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 173
        C72 173 56 156 56 136
        C56 116 72 100 92 100
        C99 72 124 54 152 58
        C175 61 193 78 198 101
        C223 97 245 116 245 141
        C245 159 230 173 211 173Z"/>

      <!-- Umjeren snijeg -->
      <g stroke="#D9EDF0" stroke-width="4"
         stroke-linecap="round" fill="none">

        <!-- Lijeva pahuljica -->
        <path d="M35 200v35 M20 209l30 17 M50 209l-30 17"/>

        <!-- Druga pahuljica -->
        <path d="M90 200v35 M75 209l30 17 M105 209l-30 17"/>

        <!-- Središnja pahuljica -->
        <path d="M145 200v35 M130 209l30 17 M160 209l-30 17"/>

        <!-- Četvrta pahuljica -->
        <path d="M200 200v35 M185 209l30 17 M215 209l-30 17"/>

        <!-- Desna pahuljica -->
        <path d="M255 200v35 M240 209l30 17 M270 209l-30 17"/>

      </g>
    </svg>`, description: "Umjeren snijeg" },
        75: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 135
        C35 135 20 120 20 101
        C20 82 35 67 54 67
        C60 38 85 19 114 23
        C137 26 154 43 159 66
        C183 62 205 81 205 105
        C205 122 191 135 173 135Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 173
        C72 173 56 156 56 136
        C56 116 72 100 92 100
        C99 72 124 54 152 58
        C175 61 193 78 198 101
        C223 97 245 116 245 141
        C245 159 230 173 211 173Z"/>

      <!-- Jake snježne pahuljice -->
      <g stroke="#D9EDF0" stroke-width="5"
         stroke-linecap="round" fill="none">

        <!-- Lijeva pahuljica -->
        <path d="M35 195v48 M14 207l42 24 M56 207l-42 24"/>
        <path d="M35 195l-7 9 M35 195l7 9
                 M35 243l-7-9 M35 243l7-9
                 M14 207l12 1 M14 207l4 11
                 M56 207l-12 1 M56 207l-4 11
                 M14 231l12-1 M14 231l4-11
                 M56 231l-12-1 M56 231l-4-11"/>

        <!-- Središnja pahuljica -->
        <path d="M145 195v48 M124 207l42 24 M166 207l-42 24"/>
        <path d="M145 195l-7 9 M145 195l7 9
                 M145 243l-7-9 M145 243l7-9
                 M124 207l12 1 M124 207l4 11
                 M166 207l-12 1 M166 207l-4 11
                 M124 231l12-1 M124 231l4-11
                 M166 231l-12-1 M166 231l-4-11"/>

        <!-- Desna pahuljica -->
        <path d="M255 195v48 M234 207l42 24 M276 207l-42 24"/>
        <path d="M255 195l-7 9 M255 195l7 9
                 M255 243l-7-9 M255 243l7-9
                 M234 207l12 1 M234 207l4 11
                 M276 207l-12 1 M276 207l-4 11
                 M234 231l12-1 M234 231l4-11
                 M276 231l-12-1 M276 231l-4-11"/>

      </g>
    </svg>`, description: "Jak snijeg" },
        77: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 135
        C35 135 20 120 20 101
        C20 82 35 67 54 67
        C60 38 85 19 114 23
        C137 26 154 43 159 66
        C183 62 205 81 205 105
        C205 122 191 135 173 135Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 173
        C72 173 56 156 56 136
        C56 116 72 100 92 100
        C99 72 124 54 152 58
        C175 61 193 78 198 101
        C223 97 245 116 245 141
        C245 159 230 173 211 173Z"/>

      <!-- Snježna zrna -->
      <g fill="#D9EDF0">

        <circle cx="35" cy="205" r="9"/>
        <circle cx="80" cy="225" r="8"/>
        <circle cx="125" cy="203" r="10"/>
        <circle cx="170" cy="225" r="8"/>
        <circle cx="215" cy="203" r="10"/>
        <circle cx="260" cy="225" r="9"/>

        <circle cx="55" cy="255" r="7"/>
        <circle cx="105" cy="260" r="9"/>
        <circle cx="150" cy="250" r="8"/>
        <circle cx="195" cy="260" r="9"/>
        <circle cx="240" cy="255" r="7"/>

      </g>
    </svg>`, description: "Snježna zrna" },
        80: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Sunce u pozadini -->
      <circle cx="105" cy="85" r="43" fill="#F5C451"/>
      <g stroke="#E5A93D" stroke-width="8" stroke-linecap="round">
        <path d="M105 25V15 M105 155v-10 M45 85H35 M175 85h-10"/>
        <path d="M63 43L55 35 M147 127l-8-8 M147 43l8-8"/>
      </g>

      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 155
        C35 155 20 140 20 121
        C20 102 35 87 54 87
        C60 58 85 39 114 43
        C137 46 154 63 159 86
        C183 82 205 101 205 125
        C205 142 191 155 173 155Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 193
        C72 193 56 176 56 156
        C56 136 72 120 92 120
        C99 92 124 74 152 78
        C175 81 193 98 198 121
        C223 117 245 136 245 161
        C245 179 230 193 211 193Z"/>

      <!-- Slabi pljuskovi -->
      <g fill="#72AFC5">
        <path d="M75 207 C75 207 64 225 64 232 A11 11 0 0 0 86 232 C86 225 75 207 75 207Z"/>
        <path d="M145 207 C145 207 134 225 134 232 A11 11 0 0 0 156 232 C156 225 145 207 145 207Z"/>
        <path d="M215 207 C215 207 204 225 204 232 A11 11 0 0 0 226 232 C226 225 215 207 215 207Z"/>
      </g>
    </svg>`, description: "Slabi pljuskovi" },
        81: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 145
        C35 145 20 130 20 111
        C20 92 35 77 54 77
        C60 48 85 29 114 33
        C137 36 154 53 159 76
        C183 72 205 91 205 115
        C205 132 191 145 173 145Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 183
        C72 183 56 166 56 146
        C56 126 72 110 92 110
        C99 82 124 64 152 68
        C175 71 193 88 198 111
        C223 107 245 126 245 151
        C245 169 230 183 211 183Z"/>

      <!-- Umjereni pljuskovi -->
      <g fill="#4D99B5">
        <path d="M35 198 C35 198 22 219 22 227 A13 13 0 0 0 48 227 C48 219 35 198 35 198Z"/>
        <path d="M90 198 C90 198 77 219 77 227 A13 13 0 0 0 103 227 C103 219 90 198 90 198Z"/>
        <path d="M145 198 C145 198 132 219 132 227 A13 13 0 0 0 158 227 C158 219 145 198 145 198Z"/>
        <path d="M200 198 C200 198 187 219 187 227 A13 13 0 0 0 213 227 C213 219 200 198 200 198Z"/>
        <path d="M255 198 C255 198 242 219 242 227 A13 13 0 0 0 268 227 C268 219 255 198 255 198Z"/>
      </g>
    </svg>`, description: "Umjereni pljuskovi" },
        82: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">
      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 135
        C35 135 20 120 20 101
        C20 82 35 67 54 67
        C60 38 85 19 114 23
        C137 26 154 43 159 66
        C183 62 205 81 205 105
        C205 122 191 135 173 135Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 173
        C72 173 56 156 56 136
        C56 116 72 100 92 100
        C99 72 124 54 152 58
        C175 61 193 78 198 101
        C223 97 245 116 245 141
        C245 159 230 173 211 173Z"/>

      <!-- Munja -->
      <path fill="#F5C451" d="
        M139 174
        L111 222
        H139
        L125 270
        L184 205
        H153
        L170 174Z"/>

      <!-- Jaki pljuskovi -->
      <g fill="#4D99B5">
        <path d="M35 210 C35 210 23 230 23 238 A12 12 0 0 0 47 238 C47 230 35 210 35 210Z"/>
        <path d="M85 210 C85 210 73 230 73 238 A12 12 0 0 0 97 238 C97 230 85 210 85 210Z"/>
        <path d="M215 210 C215 210 203 230 203 238 A12 12 0 0 0 227 238 C227 230 215 210 215 210Z"/>
        <path d="M265 210 C265 210 253 230 253 238 A12 12 0 0 0 277 238 C277 230 265 210 265 210Z"/>
      </g>
    </svg>`, description: "Jaki pljuskovi" },
        85: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 145
        C35 145 20 130 20 111
        C20 92 35 77 54 77
        C60 48 85 29 114 33
        C137 36 154 53 159 76
        C183 72 205 91 205 115
        C205 132 191 145 173 145Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 183
        C72 183 56 166 56 146
        C56 126 72 110 92 110
        C99 82 124 64 152 68
        C175 71 193 88 198 111
        C223 107 245 126 245 151
        C245 169 230 183 211 183Z"/>

      <!-- Slabi snježni pljuskovi -->
      <g stroke="#D9EDF0" stroke-width="4"
         stroke-linecap="round" fill="none">

        <!-- Lijeva pahuljica -->
        <path d="M65 207v35 M50 216l30 17 M80 216l-30 17"/>
        <path d="M65 207l-5 7 M65 207l5 7
                 M65 242l-5-7 M65 242l5-7"/>

        <!-- Središnja pahuljica -->
        <path d="M145 207v35 M130 216l30 17 M160 216l-30 17"/>
        <path d="M145 207l-5 7 M145 207l5 7
                 M145 242l-5-7 M145 242l5-7"/>

        <!-- Desna pahuljica -->
        <path d="M225 207v35 M210 216l30 17 M240 216l-30 17"/>
        <path d="M225 207l-5 7 M225 207l5 7
                 M225 242l-5-7 M225 242l5-7"/>

      </g>
    </svg>`, description: "Slabi snježni pljuskovi" },
        86: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 135
        C35 135 20 120 20 101
        C20 82 35 67 54 67
        C60 38 85 19 114 23
        C137 26 154 43 159 66
        C183 62 205 81 205 105
        C205 122 191 135 173 135Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 173
        C72 173 56 156 56 136
        C56 116 72 100 92 100
        C99 72 124 54 152 58
        C175 61 193 78 198 101
        C223 97 245 116 245 141
        C245 159 230 173 211 173Z"/>

      <!-- Jaki snježni pljuskovi -->
      <g stroke="#D9EDF0" stroke-width="4.5"
         stroke-linecap="round" fill="none">

        <!-- Lijeva pahuljica -->
        <path d="M35 195v40 M17 205l36 20 M53 205l-36 20"/>
        <path d="M35 195l-6 8 M35 195l6 8
                 M35 235l-6-8 M35 235l6-8"/>

        <!-- Druga pahuljica -->
        <path d="M90 195v40 M72 205l36 20 M108 205l-36 20"/>
        <path d="M90 195l-6 8 M90 195l6 8
                 M90 235l-6-8 M90 235l6-8"/>

        <!-- Središnja pahuljica -->
        <path d="M145 195v40 M127 205l36 20 M163 205l-36 20"/>
        <path d="M145 195l-6 8 M145 195l6 8
                 M145 235l-6-8 M145 235l6-8"/>

        <!-- Četvrta pahuljica -->
        <path d="M200 195v40 M182 205l36 20 M218 205l-36 20"/>
        <path d="M200 195l-6 8 M200 195l6 8
                 M200 235l-6-8 M200 235l6-8"/>

        <!-- Desna pahuljica -->
        <path d="M255 195v40 M237 205l36 20 M273 205l-36 20"/>
        <path d="M255 195l-6 8 M255 195l6 8
                 M255 235l-6-8 M255 235l6-8"/>

      </g>
    </svg>`, description: "Jaki snježni pljuskovi" },
        95: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 135
        C35 135 20 120 20 101
        C20 82 35 67 54 67
        C60 38 85 19 114 23
        C137 26 154 43 159 66
        C183 62 205 81 205 105
        C205 122 191 135 173 135Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 173
        C72 173 56 156 56 136
        C56 116 72 100 92 100
        C99 72 124 54 152 58
        C175 61 193 78 198 101
        C223 97 245 116 245 141
        C245 159 230 173 211 173Z"/>

      <!-- Munja -->
      <path fill="#F5C451" d="
        M145 170
        L112 220
        H141
        L123 270
        L187 202
        H155
        L173 170Z"/>

      <!-- Kiša -->
      <g fill="#4D99B5">
        <path d="M55 211 C55 211 44 229 44 236 A11 11 0 0 0 66 236 C66 229 55 211 55 211Z"/>
        <path d="M225 211 C225 211 214 229 214 236 A11 11 0 0 0 236 236 C236 229 225 211 225 211Z"/>
      </g>

    </svg>`, description: "Grmljavina" },
        96: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 125
        C35 125 20 110 20 91
        C20 72 35 57 54 57
        C60 28 85 9 114 13
        C137 16 154 33 159 56
        C183 52 205 71 205 95
        C205 112 191 125 173 125Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 163
        C72 163 56 146 56 126
        C56 106 72 90 92 90
        C99 62 124 44 152 48
        C175 51 193 68 198 91
        C223 87 245 106 245 131
        C245 149 230 163 211 163Z"/>

      <!-- Munja -->
      <path fill="#F5C451" d="
        M140 160
        L115 203
        H139
        L125 245
        L178 188
        H151
        L168 160Z"/>

      <!-- Kiša -->
      <g fill="#4D99B5">
        <path d="M40 195 C40 195 29 213 29 220 A11 11 0 0 0 51 220 C51 213 40 195 40 195Z"/>
        <path d="M245 195 C245 195 234 213 234 220 A11 11 0 0 0 256 220 C256 213 245 195 245 195Z"/>
      </g>

      <!-- Tuča -->
      <g fill="#D9EDF0">
        <circle cx="85" cy="228" r="10"/>
        <circle cx="115" cy="258" r="9"/>
        <circle cx="185" cy="258" r="9"/>
        <circle cx="215" cy="228" r="10"/>
      </g>

    </svg>`, description: "Grmljavina s tučom" },
        99: { icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 297">

      <!-- Gornji oblak -->
      <path fill="#AFC0BD" d="
        M55 115
        C35 115 20 100 20 81
        C20 62 35 47 54 47
        C60 18 85 -1 114 3
        C137 6 154 23 159 46
        C183 42 205 61 205 85
        C205 102 191 115 173 115Z"/>

      <!-- Prednji oblak -->
      <path fill="#546F6E" d="
        M93 153
        C72 153 56 136 56 116
        C56 96 72 80 92 80
        C99 52 124 34 152 38
        C175 41 193 58 198 81
        C223 77 245 96 245 121
        C245 139 230 153 211 153Z"/>

      <!-- Munja -->
      <path fill="#F5C451" d="
        M140 150
        L110 195
        H137
        L120 240
        L185 180
        H153
        L171 150Z"/>

      <!-- Jaka kiša -->
      <g fill="#4D99B5">
        <path d="M30 183 C30 183 18 202 18 210 A12 12 0 0 0 42 210 C42 202 30 183 30 183Z"/>
        <path d="M80 183 C80 183 68 202 68 210 A12 12 0 0 0 92 210 C92 202 80 183 80 183Z"/>
        <path d="M220 183 C220 183 208 202 208 210 A12 12 0 0 0 232 210 C232 202 220 183 220 183Z"/>
        <path d="M270 183 C270 183 258 202 258 210 A12 12 0 0 0 282 210 C282 202 270 183 270 183Z"/>
      </g>

      <!-- Jaka tuča -->
      <g fill="#D9EDF0">
        <circle cx="45" cy="248" r="11"/>
        <circle cx="95" cy="250" r="12"/>
        <circle cx="145" cy="260" r="11"/>
        <circle cx="195" cy="250" r="12"/>
        <circle cx="245" cy="248" r="11"/>
      </g>

    </svg>`, description: "Jaka grmljavina s tučom" }
    };

    return weather[code] || {
        icon: "🌤️",
        description: "Nepoznato vrijeme"
    };
}