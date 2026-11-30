// Bundled upstream TOML parsers. See TOML-LICENSES.md for versions, terms and build instructions.
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf, __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from == "object" || typeof from == "function")
    for (let key of __getOwnPropNames(from))
      !__hasOwnProp.call(to, key) && key !== except && __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: !0 }) : target,
  mod
));

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/internal-utils/index.js
var require_internal_utils = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/internal-utils/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: !0 });
    exports.last = last;
    exports.toKeyName = toKeyName;
    function last(arr) {
      var _a;
      return (_a = arr[arr.length - 1]) !== null && _a !== void 0 ? _a : null;
    }
    function toKeyName(node) {
      return node.type === "TOMLBare" ? node.name : node.value;
    }
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/parser-options.js
var require_parser_options = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/parser-options.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: !0 });
    exports.getTOMLVer = getTOMLVer;
    var TOMLVerImpl = class {
      constructor(major, minor) {
        this.major = major, this.minor = minor;
      }
      lt(major, minor) {
        return this.major < major || this.major === major && this.minor < minor;
      }
      gte(major, minor) {
        return this.major > major || this.major === major && this.minor >= minor;
      }
    }, TOML_VERSION_1_0 = new TOMLVerImpl(1, 0), TOML_VERSION_1_1 = new TOMLVerImpl(1, 1), DEFAULT_TOML_VERSION = TOML_VERSION_1_0, SUPPORTED_TOML_VERSIONS = {
      "1.0": TOML_VERSION_1_0,
      "1.0.0": TOML_VERSION_1_0,
      "1.1": TOML_VERSION_1_1,
      "1.1.0": TOML_VERSION_1_1,
      latest: TOML_VERSION_1_0,
      next: TOML_VERSION_1_1
    };
    function getTOMLVer(v) {
      return SUPPORTED_TOML_VERSIONS[v || "latest"] || DEFAULT_TOML_VERSION;
    }
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/errors.js
var require_errors = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/errors.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: !0 });
    exports.ParseError = void 0;
    var MESSAGES = {
      "unterminated-string": "Unterminated string constant",
      "unterminated-table-key": "Unterminated table-key",
      "unterminated-array": "Unterminated array",
      "unterminated-inline-table": "Unterminated inline table",
      "missing-key": "Empty bare keys are not allowed",
      "missing-newline": "Must be a newline",
      "missing-equals-sign": "Expected equal (=) token",
      "missing-value": "Unspecified values are invalid",
      "missing-comma": "Expected comma (,) token",
      "dupe-keys": "Defining a key multiple times is invalid",
      "unexpected-char": "Unexpected character",
      "unexpected-token": "Unexpected token",
      "invalid-control-character": "Control characters (codes < 0x1f and 0x7f) are not allowed",
      "invalid-comment-character": "Invalid code point {{cp}} within comments",
      "invalid-key-value-newline": "The key, equals sign, and value must be on the same line",
      "invalid-inline-table-newline": "No newlines are allowed between the curly braces unless they are valid within a value",
      "invalid-underscore": "Underscores are allowed between digits",
      "invalid-space": "Unexpected spaces",
      "invalid-three-quotes": "Three or more quotes are not permitted",
      "invalid-date": "Unexpected invalid date",
      "invalid-time": "Unexpected invalid time",
      "invalid-leading-zero": "Leading zeros are not allowed",
      "invalid-trailing-comma-in-inline-table": "Trailing comma is not permitted in an inline table",
      "invalid-char-in-escape-sequence": "Invalid character in escape sequence",
      "invalid-code-point": "Invalid code point {{cp}}"
    };
    function getMessage(code, data) {
      return data ? MESSAGES[code].replace(/\{\{(.*?)\}\}/gu, (_, name) => name in data ? data[name] : `{{${name}}}`) : MESSAGES[code];
    }
    var ParseError = class extends SyntaxError {
      /**
       * Initialize this ParseError instance.
       *
       */
      constructor(code, offset, line, column, data) {
        super(getMessage(code, data)), this.index = offset, this.lineNumber = line, this.column = column;
      }
    };
    exports.ParseError = ParseError;
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/tokenizer/locs.js
var require_locs = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/tokenizer/locs.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: !0 });
    exports.Locations = void 0;
    function sortedLastIndex(array, value) {
      let low = 0, high = array.length;
      for (; low < high; ) {
        let mid = low + high >>> 1, val = array[mid];
        if (val === value)
          return mid + 1;
        val < value ? low = mid + 1 : high = mid;
      }
      return low;
    }
    var Locations = class {
      constructor() {
        this.offsets = [];
      }
      addOffset(offset) {
        for (let i = this.offsets.length - 1; i >= 0; i--) {
          let element = this.offsets[i];
          if (element === offset)
            return;
          if (element < offset)
            break;
        }
        this.offsets.push(offset);
      }
      /**
       * Calculate the location of the given index.
       * @param index The index to calculate their location.
       * @returns The location of the index.
       */
      getLocFromIndex(offset) {
        let line = sortedLastIndex(this.offsets, offset) + 1, column = offset - (line === 1 ? 0 : this.offsets[line - 2]);
        return { line, column };
      }
    };
    exports.Locations = Locations;
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/tokenizer/code-point-iterator.js
var require_code_point_iterator = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/tokenizer/code-point-iterator.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: !0 });
    exports.CodePointIterator = void 0;
    var locs_1 = require_locs(), CodePointIterator = class {
      /**
       * Initialize this char iterator.
       */
      constructor(text) {
        this.locs = new locs_1.Locations(), this.lastCodePoint = 0, this.start = -1, this.end = 0, this.text = text;
      }
      next() {
        return this.lastCodePoint === -1 ? -1 : this.lastCodePoint = this.moveAt(this.end);
      }
      getLocFromIndex(index) {
        return this.locs.getLocFromIndex(index);
      }
      eat(cp) {
        return this.text.codePointAt(this.end) === cp ? (this.next(), !0) : !1;
      }
      moveAt(offset) {
        var _a;
        this.start = this.end = offset;
        let cp = (_a = this.text.codePointAt(this.start)) !== null && _a !== void 0 ? _a : -1;
        if (cp === -1)
          return this.end = this.start, cp;
        let shift = cp >= 65536 ? 2 : 1;
        if (this.end += shift, cp === 10)
          this.locs.addOffset(this.end);
        else if (cp === 13)
          return this.text.codePointAt(this.end) === 10 && (this.end++, this.locs.addOffset(this.end)), 10;
        return cp;
      }
    };
    exports.CodePointIterator = CodePointIterator;
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/tokenizer/code-point.js
var require_code_point = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/tokenizer/code-point.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: !0 });
    exports.isControl = isControl;
    exports.isWhitespace = isWhitespace;
    exports.isEOL = isEOL;
    exports.isLetter = isLetter;
    exports.isDigit = isDigit;
    exports.isHexDig = isHexDig;
    exports.isOctalDig = isOctalDig;
    exports.isHighSurrogate = isHighSurrogate;
    exports.isLowSurrogate = isLowSurrogate;
    exports.isUnicodeScalarValue = isUnicodeScalarValue;
    function isControl(cp) {
      return cp >= 0 && cp <= 31;
    }
    function isWhitespace(cp) {
      return cp === 9 || cp === 32;
    }
    function isEOL(cp) {
      return cp === 10 || cp === 13;
    }
    function isUpperLetter(cp) {
      return cp >= 65 && cp <= 90;
    }
    function isLowerLetter(cp) {
      return cp >= 97 && cp <= 122;
    }
    function isLetter(cp) {
      return isLowerLetter(cp) || isUpperLetter(cp);
    }
    function isDigit(cp) {
      return cp >= 48 && cp <= 57;
    }
    function isHexDig(cp) {
      return isDigit(cp) || cp >= 97 && cp <= 102 || cp >= 65 && cp <= 70;
    }
    function isOctalDig(cp) {
      return cp >= 48 && cp <= 55;
    }
    function isHighSurrogate(cp) {
      return cp >= 55296 && cp <= 57343;
    }
    function isLowSurrogate(cp) {
      return cp >= 56320 && cp <= 57343;
    }
    function isUnicodeScalarValue(cp) {
      return cp >= 0 && cp <= 55295 || cp >= 57344 && cp <= 1114111;
    }
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/tokenizer/tokenizer.js
var require_tokenizer = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/tokenizer/tokenizer.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: !0 });
    exports.Tokenizer = void 0;
    var errors_1 = require_errors(), parser_options_1 = require_parser_options(), code_point_iterator_1 = require_code_point_iterator(), code_point_1 = require_code_point(), HAS_BIGINT = typeof BigInt < "u", RADIX_PREFIXES = {
      16: "0x",
      10: "",
      8: "0o",
      2: "0b"
    }, ESCAPES_1_0 = {
      // escape-seq-char =  %x22         ; "    quotation mark  U+0022
      34: 34,
      // escape-seq-char =/ %x5C         ; \    reverse solidus U+005C
      92: 92,
      // escape-seq-char =/ %x62         ; b    backspace       U+0008
      98: 8,
      // escape-seq-char =/ %x66         ; f    form feed       U+000C
      102: 12,
      // escape-seq-char =/ %x6E         ; n    line feed       U+000A
      110: 10,
      // escape-seq-char =/ %x72         ; r    carriage return U+000D
      114: 13,
      // escape-seq-char =/ %x74         ; t    tab             U+0009
      116: 9
    }, ESCAPES_LATEST = Object.assign(Object.assign({}, ESCAPES_1_0), {
      // escape-seq-char =/ %x65         ; e    escape          U+001B
      // Added in TOML 1.1
      101: 27
      /* CodePoint.ESCAPE */
    }), Tokenizer = class {
      /**
       * Initialize this tokenizer.
       */
      constructor(text, parserOptions) {
        this.backCode = !1, this.lastCodePoint = 0, this.state = "DATA", this.token = null, this.tokenStart = -1, this.valuesEnabled = !1, this.text = text, this.parserOptions = parserOptions || {}, this.codePointIterator = new code_point_iterator_1.CodePointIterator(text), this.tomlVersion = (0, parser_options_1.getTOMLVer)(this.parserOptions.tomlVersion), this.ESCAPES = this.tomlVersion.gte(1, 1) ? ESCAPES_LATEST : ESCAPES_1_0;
      }
      get start() {
        return this.codePointIterator.start;
      }
      get end() {
        return this.codePointIterator.end;
      }
      getLocFromIndex(index) {
        return this.codePointIterator.getLocFromIndex(index);
      }
      /**
       * Report an invalid character error.
       */
      reportParseError(code, data) {
        let offset = this.codePointIterator.start, loc = this.codePointIterator.getLocFromIndex(offset);
        throw new errors_1.ParseError(code, offset, loc.line, loc.column, data);
      }
      /**
       * Get the next token.
       */
      nextToken() {
        let token = this.token;
        if (token != null)
          return this.token = null, token;
        let cp = this.lastCodePoint;
        for (; cp !== -1 && !this.token; ) {
          cp = this.nextCode();
          let nextState = this[this.state](cp);
          if (!nextState)
            throw new Error(`Unknown error: pre state=${this.state}`);
          this.state = nextState;
        }
        return token = this.token, this.token = null, token;
      }
      /**
       * Get the next code point.
       */
      nextCode() {
        return this.lastCodePoint === -1 ? -1 : this.backCode ? (this.backCode = !1, this.lastCodePoint) : this.lastCodePoint = this.codePointIterator.next();
      }
      /**
       * Eat the next code point.
       */
      eatCode(cp) {
        return this.lastCodePoint === -1 ? !1 : this.backCode ? this.lastCodePoint === cp ? (this.backCode = !1, !0) : !1 : this.codePointIterator.eat(cp);
      }
      /**
       * Moves the character position to the given position.
       */
      moveAt(loc) {
        this.backCode && (this.backCode = !1), this.lastCodePoint = this.codePointIterator.moveAt(loc);
      }
      /**
       * Back the current code point as the given state.
       */
      back(state) {
        return this.backCode = !0, state;
      }
      punctuatorToken() {
        this.startToken(), this.endToken("Punctuator", "end");
      }
      startToken() {
        this.tokenStart = this.codePointIterator.start;
      }
      /**
       * Commit the current token.
       */
      endToken(type, pos, option1, option2) {
        let { tokenStart } = this, end = this.codePointIterator[pos], range = [tokenStart, end], loc = {
          start: this.codePointIterator.getLocFromIndex(tokenStart),
          end: this.codePointIterator.getLocFromIndex(end)
        };
        if (type === "Block")
          this.token = {
            type,
            value: this.text.slice(tokenStart + 1, end),
            range,
            loc
          };
        else {
          let token, value = this.text.slice(tokenStart, end);
          if (type === "BasicString" || type === "LiteralString" || type === "MultiLineBasicString" || type === "MultiLineLiteralString")
            token = {
              type,
              value,
              string: option1,
              range,
              loc
            };
          else if (type === "Integer") {
            let text = option1;
            token = {
              type,
              value,
              number: parseInt(text, option2),
              bigint: HAS_BIGINT ? BigInt(RADIX_PREFIXES[option2] + text) : null,
              range,
              loc
            };
          } else type === "Float" ? token = {
            type,
            value,
            number: option1,
            range,
            loc
          } : type === "Boolean" ? token = {
            type,
            value,
            boolean: option1,
            range,
            loc
          } : type === "LocalDate" || type === "LocalTime" || type === "LocalDateTime" || type === "OffsetDateTime" ? token = {
            type,
            value,
            date: option1,
            range,
            loc
          } : token = {
            type,
            value,
            range,
            loc
          };
          this.token = token;
        }
      }
      DATA(cp) {
        for (; (0, code_point_1.isWhitespace)(cp) || (0, code_point_1.isEOL)(cp); )
          cp = this.nextCode();
        if (cp === 35)
          return this.startToken(), "COMMENT";
        if (cp === 34)
          return this.startToken(), "BASIC_STRING";
        if (cp === 39)
          return this.startToken(), "LITERAL_STRING";
        if (cp === 46 || // .
        cp === 61 || // =
        cp === 91 || // [
        cp === 93 || // ]
        cp === 123 || // {
        cp === 125 || // }
        cp === 44)
          return this.punctuatorToken(), "DATA";
        if (this.valuesEnabled) {
          if (cp === 45 || cp === 43)
            return this.startToken(), "SIGN";
          if (cp === 110 || cp === 105)
            return this.startToken(), this.back("NAN_OR_INF");
          if ((0, code_point_1.isDigit)(cp))
            return this.startToken(), this.back("NUMBER");
          if (cp === 116 || cp === 102)
            return this.startToken(), this.back("BOOLEAN");
        } else if (isUnquotedKeyChar(cp, this.tomlVersion))
          return this.startToken(), "BARE";
        return cp === -1 ? "DATA" : this.reportParseError("unexpected-char");
      }
      COMMENT(cp) {
        let processCommentChar = this.tomlVersion.gte(1, 1) ? (c) => {
          isAllowedCommentCharacter(c) || this.reportParseError("invalid-comment-character");
        } : (c) => {
          isControlOtherThanTab(c) && this.reportParseErrorControlChar();
        };
        for (; !(0, code_point_1.isEOL)(cp) && cp !== -1; )
          processCommentChar(cp), cp = this.nextCode();
        return this.endToken("Block", "start"), "DATA";
      }
      BARE(cp) {
        for (; isUnquotedKeyChar(cp, this.tomlVersion); )
          cp = this.nextCode();
        return this.endToken("Bare", "start"), this.back("DATA");
      }
      BASIC_STRING(cp) {
        if (cp === 34)
          return cp = this.nextCode(), cp === 34 ? "MULTI_LINE_BASIC_STRING" : (this.endToken("BasicString", "start", ""), this.back("DATA"));
        let out = [];
        for (; cp !== 34 && cp !== -1 && cp !== 10; ) {
          if (isControlOtherThanTab(cp))
            return this.reportParseErrorControlChar();
          if (cp === 92) {
            cp = this.nextCode();
            let ecp = this.ESCAPES[cp];
            if (ecp) {
              out.push(ecp), cp = this.nextCode();
              continue;
            } else if (cp === 117) {
              let code = this.parseUnicode(4);
              out.push(code), cp = this.nextCode();
              continue;
            } else if (cp === 85) {
              let code = this.parseUnicode(8);
              out.push(code), cp = this.nextCode();
              continue;
            } else if (cp === 120 && this.tomlVersion.gte(1, 1)) {
              let code = this.parseUnicode(2);
              out.push(code), cp = this.nextCode();
              continue;
            }
            return this.reportParseError("invalid-char-in-escape-sequence");
          }
          out.push(cp), cp = this.nextCode();
        }
        return cp !== 34 ? this.reportParseError("unterminated-string") : (this.endToken("BasicString", "end", String.fromCodePoint(...out)), "DATA");
      }
      MULTI_LINE_BASIC_STRING(cp) {
        let out = [];
        for (cp === 10 && (cp = this.nextCode()); cp !== -1; ) {
          if (cp !== 10 && isControlOtherThanTab(cp))
            return this.reportParseErrorControlChar();
          if (cp === 34) {
            let startPos = this.codePointIterator.start;
            if (this.eatCode(
              34
              /* CodePoint.QUOTATION_MARK */
            ) && this.eatCode(
              34
              /* CodePoint.QUOTATION_MARK */
            ))
              return this.eatCode(
                34
                /* CodePoint.QUOTATION_MARK */
              ) && (out.push(
                34
                /* CodePoint.QUOTATION_MARK */
              ), this.eatCode(
                34
                /* CodePoint.QUOTATION_MARK */
              ) && (out.push(
                34
                /* CodePoint.QUOTATION_MARK */
              ), this.eatCode(
                34
                /* CodePoint.QUOTATION_MARK */
              ))) ? (this.moveAt(startPos), this.reportParseError("invalid-three-quotes")) : (this.endToken("MultiLineBasicString", "end", String.fromCodePoint(...out)), "DATA");
            this.moveAt(startPos);
          }
          if (cp === 92) {
            cp = this.nextCode();
            let ecp = this.ESCAPES[cp];
            if (ecp) {
              out.push(ecp), cp = this.nextCode();
              continue;
            } else if (cp === 117) {
              let code = this.parseUnicode(4);
              out.push(code), cp = this.nextCode();
              continue;
            } else if (cp === 85) {
              let code = this.parseUnicode(8);
              out.push(code), cp = this.nextCode();
              continue;
            } else if (cp === 120 && this.tomlVersion.gte(1, 1)) {
              let code = this.parseUnicode(2);
              out.push(code), cp = this.nextCode();
              continue;
            } else if (cp === 10) {
              for (cp = this.nextCode(); (0, code_point_1.isWhitespace)(cp) || cp === 10; )
                cp = this.nextCode();
              continue;
            } else if ((0, code_point_1.isWhitespace)(cp)) {
              let valid = !0, startPos = this.codePointIterator.start, nextCp;
              for (; (nextCp = this.nextCode()) !== -1 && nextCp !== 10; )
                if (!(0, code_point_1.isWhitespace)(nextCp)) {
                  this.moveAt(startPos), valid = !1;
                  break;
                }
              if (valid) {
                for (cp = this.nextCode(); (0, code_point_1.isWhitespace)(cp) || cp === 10; )
                  cp = this.nextCode();
                continue;
              }
            }
            return this.reportParseError("invalid-char-in-escape-sequence");
          }
          out.push(cp), cp = this.nextCode();
        }
        return this.reportParseError("unterminated-string");
      }
      LITERAL_STRING(cp) {
        if (cp === 39)
          return cp = this.nextCode(), cp === 39 ? "MULTI_LINE_LITERAL_STRING" : (this.endToken("LiteralString", "start", ""), this.back("DATA"));
        let out = [];
        for (; cp !== 39 && cp !== -1 && cp !== 10; ) {
          if (isControlOtherThanTab(cp))
            return this.reportParseErrorControlChar();
          out.push(cp), cp = this.nextCode();
        }
        return cp !== 39 ? this.reportParseError("unterminated-string") : (this.endToken("LiteralString", "end", String.fromCodePoint(...out)), "DATA");
      }
      MULTI_LINE_LITERAL_STRING(cp) {
        let out = [];
        for (cp === 10 && (cp = this.nextCode()); cp !== -1; ) {
          if (cp !== 10 && isControlOtherThanTab(cp))
            return this.reportParseErrorControlChar();
          if (cp === 39) {
            let startPos = this.codePointIterator.start;
            if (this.eatCode(
              39
              /* CodePoint.SINGLE_QUOTE */
            ) && this.eatCode(
              39
              /* CodePoint.SINGLE_QUOTE */
            ))
              return this.eatCode(
                39
                /* CodePoint.SINGLE_QUOTE */
              ) && (out.push(
                39
                /* CodePoint.SINGLE_QUOTE */
              ), this.eatCode(
                39
                /* CodePoint.SINGLE_QUOTE */
              ) && (out.push(
                39
                /* CodePoint.SINGLE_QUOTE */
              ), this.eatCode(
                39
                /* CodePoint.SINGLE_QUOTE */
              ))) ? (this.moveAt(startPos), this.reportParseError("invalid-three-quotes")) : (this.endToken("MultiLineLiteralString", "end", String.fromCodePoint(...out)), "DATA");
            this.moveAt(startPos);
          }
          out.push(cp), cp = this.nextCode();
        }
        return this.reportParseError("unterminated-string");
      }
      SIGN(cp) {
        return cp === 110 || cp === 105 ? this.back("NAN_OR_INF") : (0, code_point_1.isDigit)(cp) ? this.back("NUMBER") : this.reportParseError("unexpected-char");
      }
      NAN_OR_INF(cp) {
        if (cp === 110) {
          let startPos = this.codePointIterator.start;
          if (this.eatCode(
            97
            /* CodePoint.LATIN_SMALL_A */
          ) && this.eatCode(
            110
            /* CodePoint.LATIN_SMALL_N */
          ))
            return this.endToken("Float", "end", NaN), "DATA";
          this.moveAt(startPos);
        } else if (cp === 105) {
          let startPos = this.codePointIterator.start;
          if (this.eatCode(
            110
            /* CodePoint.LATIN_SMALL_N */
          ) && this.eatCode(
            102
            /* CodePoint.LATIN_SMALL_F */
          ))
            return this.endToken("Float", "end", this.text[this.tokenStart] === "-" ? -1 / 0 : 1 / 0), "DATA";
          this.moveAt(startPos);
        }
        return this.reportParseError("unexpected-char");
      }
      NUMBER(cp) {
        let start = this.text[this.tokenStart], sign = start === "+" ? 43 : start === "-" ? 45 : 0;
        if (cp === 48) {
          if (sign === 0) {
            let startPos = this.codePointIterator.start, nextCp2 = this.nextCode();
            if ((0, code_point_1.isDigit)(nextCp2)) {
              let nextNextCp = this.nextCode();
              if (nextNextCp === 58) {
                let data = {
                  hasDate: !1,
                  year: 0,
                  month: 0,
                  day: 0,
                  hour: Number(String.fromCodePoint(48, nextCp2)),
                  minute: 0,
                  second: 0
                };
                return this.data = data, "TIME_MINUTE";
              }
              if ((0, code_point_1.isDigit)(nextNextCp)) {
                let nextNextNextCp = this.nextCode();
                if ((0, code_point_1.isDigit)(nextNextNextCp) && this.eatCode(
                  45
                  /* CodePoint.DASH */
                )) {
                  let data = {
                    hasDate: !0,
                    year: Number(String.fromCodePoint(48, nextCp2, nextNextCp, nextNextNextCp)),
                    month: 0,
                    day: 0,
                    hour: 0,
                    minute: 0,
                    second: 0
                  };
                  return this.data = data, "DATE_MONTH";
                }
              }
              return this.moveAt(startPos), this.reportParseError("invalid-leading-zero");
            }
            this.moveAt(startPos);
          }
          if (cp = this.nextCode(), cp === 120 || cp === 111 || cp === 98)
            return sign !== 0 ? this.reportParseError("unexpected-char") : cp === 120 ? "HEX" : cp === 111 ? "OCTAL" : "BINARY";
          if (cp === 101 || cp === 69) {
            let data = {
              // Float values -0.0 and +0.0 are valid and should map according to IEEE 754.
              minus: sign === 45,
              left: [
                48
                /* CodePoint.DIGIT_0 */
              ]
            };
            return this.data = data, "EXPONENT_RIGHT";
          }
          if (cp === 46) {
            let data = {
              minus: sign === 45,
              absInt: [
                48
                /* CodePoint.DIGIT_0 */
              ]
            };
            return this.data = data, "FRACTIONAL_RIGHT";
          }
          return this.endToken("Integer", "start", "0", 10), this.back("DATA");
        }
        let { out, nextCp, hasUnderscore } = this.parseDigits(cp, code_point_1.isDigit);
        if (nextCp === 45 && sign === 0 && !hasUnderscore && out.length === 4) {
          let data = {
            hasDate: !0,
            year: Number(String.fromCodePoint(...out)),
            month: 0,
            day: 0,
            hour: 0,
            minute: 0,
            second: 0
          };
          return this.data = data, "DATE_MONTH";
        }
        if (nextCp === 58 && sign === 0 && !hasUnderscore && out.length === 2) {
          let data = {
            hasDate: !1,
            year: 0,
            month: 0,
            day: 0,
            hour: Number(String.fromCodePoint(...out)),
            minute: 0,
            second: 0
          };
          return this.data = data, "TIME_MINUTE";
        }
        if (nextCp === 101 || nextCp === 69) {
          let data = {
            minus: sign === 45,
            left: out
          };
          return this.data = data, "EXPONENT_RIGHT";
        }
        if (nextCp === 46) {
          let data = {
            minus: sign === 45,
            absInt: out
          };
          return this.data = data, "FRACTIONAL_RIGHT";
        }
        return this.endToken("Integer", "start", sign === 45 ? String.fromCodePoint(45, ...out) : String.fromCodePoint(...out), 10), this.back("DATA");
      }
      HEX(cp) {
        let { out } = this.parseDigits(cp, code_point_1.isHexDig);
        return this.endToken("Integer", "start", String.fromCodePoint(...out), 16), this.back("DATA");
      }
      OCTAL(cp) {
        let { out } = this.parseDigits(cp, code_point_1.isOctalDig);
        return this.endToken("Integer", "start", String.fromCodePoint(...out), 8), this.back("DATA");
      }
      BINARY(cp) {
        let { out } = this.parseDigits(
          cp,
          (c) => c === 48 || c === 49
          /* CodePoint.DIGIT_1 */
        );
        return this.endToken("Integer", "start", String.fromCodePoint(...out), 2), this.back("DATA");
      }
      FRACTIONAL_RIGHT(cp) {
        let { minus, absInt } = this.data, { out, nextCp } = this.parseDigits(cp, code_point_1.isDigit), absNum = [...absInt, 46, ...out];
        if (nextCp === 101 || nextCp === 69) {
          let data = {
            minus,
            left: absNum
          };
          return this.data = data, "EXPONENT_RIGHT";
        }
        let value = Number(minus ? String.fromCodePoint(45, ...absNum) : String.fromCodePoint(...absNum));
        return this.endToken("Float", "start", value), this.back("DATA");
      }
      EXPONENT_RIGHT(cp) {
        let { left, minus: leftMinus } = this.data, minus = !1;
        (cp === 45 || cp === 43) && (minus = cp === 45, cp = this.nextCode());
        let { out } = this.parseDigits(cp, code_point_1.isDigit), right = out;
        minus && right.unshift(
          45
          /* CodePoint.DASH */
        );
        let value = Number(leftMinus ? String.fromCodePoint(45, ...left, 101, ...right) : String.fromCodePoint(...left, 101, ...right));
        return this.endToken("Float", "start", value), this.back("DATA");
      }
      BOOLEAN(cp) {
        if (cp === 116) {
          let startPos = this.codePointIterator.start;
          if (this.eatCode(
            114
            /* CodePoint.LATIN_SMALL_R */
          ) && this.eatCode(
            117
            /* CodePoint.LATIN_SMALL_U */
          ) && this.eatCode(
            101
            /* CodePoint.LATIN_SMALL_E */
          ))
            return this.endToken("Boolean", "end", !0), "DATA";
          this.moveAt(startPos);
        } else if (cp === 102) {
          let startPos = this.codePointIterator.start;
          if (this.eatCode(
            97
            /* CodePoint.LATIN_SMALL_A */
          ) && this.eatCode(
            108
            /* CodePoint.LATIN_SMALL_L */
          ) && this.eatCode(
            115
            /* CodePoint.LATIN_SMALL_S */
          ) && this.eatCode(
            101
            /* CodePoint.LATIN_SMALL_E */
          ))
            return this.endToken("Boolean", "end", !1), "DATA";
          this.moveAt(startPos);
        }
        return this.reportParseError("unexpected-char");
      }
      DATE_MONTH(cp) {
        let start = this.codePointIterator.start;
        if (!(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        if (cp = this.nextCode(), !(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        if (cp = this.nextCode(), cp !== 45)
          return this.reportParseError("unexpected-char");
        let end = this.codePointIterator.start, data = this.data;
        return data.month = Number(this.text.slice(start, end)), "DATE_DAY";
      }
      DATE_DAY(cp) {
        let start = this.codePointIterator.start;
        if (!(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        if (cp = this.nextCode(), !(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        let end = this.codePointIterator.end, data = this.data;
        if (data.day = Number(this.text.slice(start, end)), !isValidDate(data.year, data.month, data.day))
          return this.reportParseError("invalid-date");
        if (cp = this.nextCode(), cp === 84 || cp === 116)
          return "TIME_HOUR";
        if (cp === 32) {
          let startPos = this.codePointIterator.start;
          if ((0, code_point_1.isDigit)(this.nextCode()) && (0, code_point_1.isDigit)(this.nextCode()))
            return this.moveAt(startPos), "TIME_HOUR";
          this.moveAt(startPos);
        }
        let dateValue = getDateFromDateTimeData(data, "");
        return this.endToken("LocalDate", "start", dateValue), this.back("DATA");
      }
      TIME_HOUR(cp) {
        let start = this.codePointIterator.start;
        if (!(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        if (cp = this.nextCode(), !(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        if (cp = this.nextCode(), cp !== 58)
          return this.reportParseError("unexpected-char");
        let end = this.codePointIterator.start, data = this.data;
        return data.hour = Number(this.text.slice(start, end)), "TIME_MINUTE";
      }
      TIME_MINUTE(cp) {
        let start = this.codePointIterator.start;
        if (!(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        if (cp = this.nextCode(), !(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        let end = this.codePointIterator.end, data = this.data;
        return data.minute = Number(this.text.slice(start, end)), cp = this.nextCode(), cp === 58 ? "TIME_SECOND" : this.tomlVersion.lt(1, 1) ? this.reportParseError("unexpected-char") : isValidTime(data.hour, data.minute, data.second) ? this.processTimeEnd(cp, data) : this.reportParseError("invalid-time");
      }
      TIME_SECOND(cp) {
        let start = this.codePointIterator.start;
        if (!(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        if (cp = this.nextCode(), !(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        let end = this.codePointIterator.end, data = this.data;
        return data.second = Number(this.text.slice(start, end)), isValidTime(data.hour, data.minute, data.second) ? (cp = this.nextCode(), cp === 46 ? "TIME_SEC_FRAC" : this.processTimeEnd(cp, data)) : this.reportParseError("invalid-time");
      }
      TIME_SEC_FRAC(cp) {
        if (!(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        let start = this.codePointIterator.start;
        for (; (0, code_point_1.isDigit)(cp); )
          cp = this.nextCode();
        let end = this.codePointIterator.start, data = this.data;
        return data.frac = this.text.slice(start, end), this.processTimeEnd(cp, data);
      }
      processTimeEnd(cp, data) {
        if (data.hasDate) {
          if (cp === 45 || cp === 43)
            return data.offsetSign = cp, "TIME_OFFSET";
          if (cp === 90 || cp === 122) {
            let dateValue3 = getDateFromDateTimeData(data, "Z");
            return this.endToken("OffsetDateTime", "end", dateValue3), "DATA";
          }
          let dateValue2 = getDateFromDateTimeData(data, "");
          return this.endToken("LocalDateTime", "start", dateValue2), this.back("DATA");
        }
        let dateValue = getDateFromDateTimeData(data, "");
        return this.endToken("LocalTime", "start", dateValue), this.back("DATA");
      }
      TIME_OFFSET(cp) {
        if (!(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        let hourStart = this.codePointIterator.start;
        if (cp = this.nextCode(), !(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        if (cp = this.nextCode(), cp !== 58)
          return this.reportParseError("unexpected-char");
        let hourEnd = this.codePointIterator.start;
        cp = this.nextCode();
        let minuteStart = this.codePointIterator.start;
        if (!(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        if (cp = this.nextCode(), !(0, code_point_1.isDigit)(cp))
          return this.reportParseError("unexpected-char");
        let minuteEnd = this.codePointIterator.end, hour = Number(this.text.slice(hourStart, hourEnd)), minute = Number(this.text.slice(minuteStart, minuteEnd));
        if (!isValidTime(hour, minute, 0))
          return this.reportParseError("invalid-time");
        let data = this.data, dateValue = getDateFromDateTimeData(data, `${String.fromCodePoint(data.offsetSign)}${padStart(hour, 2)}:${padStart(minute, 2)}`);
        return this.endToken("OffsetDateTime", "end", dateValue), "DATA";
      }
      parseDigits(cp, checkDigit) {
        if (cp === 95)
          return this.reportParseError("invalid-underscore");
        if (!checkDigit(cp))
          return this.reportParseError("unexpected-char");
        let out = [], before = 0, hasUnderscore = !1;
        for (; checkDigit(cp) || cp === 95; ) {
          if (cp === 95) {
            if (hasUnderscore = !0, before === 95)
              return this.reportParseError("invalid-underscore");
          } else
            out.push(cp);
          before = cp, cp = this.nextCode();
        }
        return before === 95 ? this.reportParseError("invalid-underscore") : {
          out,
          nextCp: cp,
          hasUnderscore
        };
      }
      parseUnicode(count) {
        let startLoc = this.codePointIterator.start, start = this.codePointIterator.end, charCount = 0, cp;
        for (; (cp = this.nextCode()) !== -1; ) {
          if (!(0, code_point_1.isHexDig)(cp))
            return this.moveAt(startLoc), this.reportParseError("invalid-char-in-escape-sequence");
          if (charCount++, charCount >= count)
            break;
        }
        let end = this.codePointIterator.end, code = this.text.slice(start, end), codePoint = parseInt(code, 16);
        return (0, code_point_1.isUnicodeScalarValue)(codePoint) ? codePoint : this.reportParseError("invalid-code-point", { cp: code });
      }
      reportParseErrorControlChar() {
        return this.reportParseError("invalid-control-character");
      }
    };
    exports.Tokenizer = Tokenizer;
    function isUnquotedKeyChar(cp, tomlVersion) {
      return (0, code_point_1.isLetter)(cp) || (0, code_point_1.isDigit)(cp) || cp === 95 || cp === 45 ? !0 : tomlVersion.lt(1, 1) ? !1 : cp === 178 || cp === 179 || cp === 185 || 188 <= cp && cp <= 190 || 192 <= cp && cp <= 214 || 216 <= cp && cp <= 246 || 248 <= cp && cp <= 891 || 895 <= cp && cp <= 8191 || 8204 <= cp && cp <= 8205 || 8255 <= cp && cp <= 8256 || 8304 <= cp && cp <= 8591 || 9312 <= cp && cp <= 9471 || 11264 <= cp && cp <= 12271 || 12289 <= cp && cp <= 55295 || 63744 <= cp && cp <= 64975 || 65008 <= cp && cp <= 65533 || 65536 <= cp && cp <= 983039;
    }
    function isControlOtherThanTab(cp) {
      return (0, code_point_1.isControl)(cp) && cp !== 9 || cp === 127;
    }
    function isAllowedCommentCharacter(cp) {
      return 1 <= cp && cp <= 9 || 14 <= cp && cp <= 127 || isNonAscii(cp);
    }
    function isNonAscii(cp) {
      return 128 <= cp && cp <= 55295 || 57344 <= cp && cp <= 1114111;
    }
    function isValidDate(y, m, d) {
      if (y >= 0 && m <= 12 && m >= 1 && d >= 1) {
        let maxDayOfMonth = m === 2 ? y & 3 || !(y % 25) && y & 15 ? 28 : 29 : 30 + (m + (m >> 3) & 1);
        return d <= maxDayOfMonth;
      }
      return !1;
    }
    function isValidTime(h, m, s) {
      return !(h >= 24 || h < 0 || m > 59 || m < 0 || s > 60 || s < 0);
    }
    function getDateFromDateTimeData(data, timeZone) {
      let year = padStart(data.year, 4), month = data.month ? padStart(data.month, 2) : "01", day = data.day ? padStart(data.day, 2) : "01", hour = padStart(data.hour, 2), minute = padStart(data.minute, 2), second = padStart(data.second, 2), textDate = `${year}-${month}-${day}`, frac = data.frac ? `.${data.frac}` : "", dateValue = /* @__PURE__ */ new Date(`${textDate}T${hour}:${minute}:${second}${frac}${timeZone}`);
      return !isNaN(dateValue.getTime()) || data.second !== 60 ? dateValue : /* @__PURE__ */ new Date(`${textDate}T${hour}:${minute}:59${frac}${timeZone}`);
    }
    function padStart(num, maxLength) {
      return String(num).padStart(maxLength, "0");
    }
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/tokenizer/index.js
var require_tokenizer2 = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/tokenizer/index.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      k2 === void 0 && (k2 = k);
      var desc = Object.getOwnPropertyDescriptor(m, k);
      (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) && (desc = { enumerable: !0, get: function() {
        return m[k];
      } }), Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      k2 === void 0 && (k2 = k), o[k2] = m[k];
    })), __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p) && __createBinding(exports2, m, p);
    };
    Object.defineProperty(exports, "__esModule", { value: !0 });
    __exportStar(require_tokenizer(), exports);
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/toml-parser/keys-resolver.js
var require_keys_resolver = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/toml-parser/keys-resolver.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: !0 });
    exports.KeysResolver = void 0;
    var internal_utils_1 = require_internal_utils(), KeysResolver = class {
      constructor(ctx) {
        this.rootKeys = /* @__PURE__ */ new Map(), this.tables = [], this.ctx = ctx;
      }
      applyResolveKeyForTable(node) {
        let keys = this.rootKeys, peekKeyIndex = node.key.keys.length - 1;
        for (let index = 0; index < peekKeyIndex; index++) {
          let keyNode = node.key.keys[index], keyName = (0, internal_utils_1.toKeyName)(keyNode);
          node.resolvedKey.push(keyName);
          let keyStore = keys.get(keyName);
          if (!keyStore)
            keyStore = { node: keyNode, keys: /* @__PURE__ */ new Map() }, keys.set(keyName, keyStore);
          else if (keyStore.table === "array") {
            let peekIndex = keyStore.peekIndex;
            node.resolvedKey.push(peekIndex), keyStore = keyStore.keys.get(peekIndex);
          }
          keys = keyStore.keys;
        }
        let lastKeyNode = node.key.keys[peekKeyIndex], lastKeyName = (0, internal_utils_1.toKeyName)(lastKeyNode);
        node.resolvedKey.push(lastKeyName);
        let lastKeyStore = keys.get(lastKeyName);
        if (lastKeyStore)
          if (lastKeyStore.table)
            if (lastKeyStore.table === "array")
              if (node.kind === "array") {
                let newKeyStore = {
                  node: lastKeyNode,
                  keys: /* @__PURE__ */ new Map()
                }, newIndex = lastKeyStore.peekIndex + 1;
                node.resolvedKey.push(newIndex), lastKeyStore.keys.set(newIndex, newKeyStore), lastKeyStore.peekIndex = newIndex, this.tables.push({ node, keys: newKeyStore.keys });
              } else
                this.ctx.reportParseError("dupe-keys", lastKeyNode);
            else
              this.ctx.reportParseError("dupe-keys", lastKeyNode);
          else if (node.kind === "array")
            this.ctx.reportParseError("dupe-keys", lastKeyNode);
          else {
            let transformKey = {
              table: node.kind,
              node: lastKeyNode,
              keys: lastKeyStore.keys
            };
            keys.set(lastKeyName, transformKey), this.tables.push({ node, keys: transformKey.keys });
          }
        else if (node.kind === "array") {
          node.resolvedKey.push(0);
          let newKeyStore = {
            node: lastKeyNode,
            keys: /* @__PURE__ */ new Map()
          };
          keys.set(lastKeyName, {
            table: node.kind,
            node: lastKeyNode,
            keys: /* @__PURE__ */ new Map([[0, newKeyStore]]),
            peekIndex: 0
          }), this.tables.push({ node, keys: newKeyStore.keys });
        } else {
          let newKeyStore = {
            table: node.kind,
            node: lastKeyNode,
            keys: /* @__PURE__ */ new Map()
          };
          keys.set(lastKeyName, newKeyStore), this.tables.push({ node, keys: newKeyStore.keys });
        }
      }
      verifyDuplicateKeys(node) {
        for (let body of node.body)
          body.type === "TOMLKeyValue" && verifyDuplicateKeysForKeyValue(this.ctx, this.rootKeys, body);
        for (let { node: tableNode, keys } of this.tables)
          for (let body of tableNode.body)
            verifyDuplicateKeysForKeyValue(this.ctx, keys, body);
      }
    };
    exports.KeysResolver = KeysResolver;
    function verifyDuplicateKeysForKeyValue(ctx, defineKeys, node) {
      let keys = defineKeys, lastKey = (0, internal_utils_1.last)(node.key.keys);
      for (let keyNode of node.key.keys) {
        let key = (0, internal_utils_1.toKeyName)(keyNode), defineKey = keys.get(key);
        defineKey ? ((defineKey.value === 0 || lastKey === keyNode || defineKey.table) && ctx.reportParseError("dupe-keys", getAfterNode(keyNode, defineKey.node)), defineKey.value = 1) : (lastKey === keyNode ? defineKey = {
          value: 0,
          node: keyNode,
          keys: /* @__PURE__ */ new Map()
        } : defineKey = {
          value: 1,
          node: keyNode,
          keys: /* @__PURE__ */ new Map()
        }, keys.set(key, defineKey)), keys = defineKey.keys;
      }
      node.value.type === "TOMLInlineTable" ? verifyDuplicateKeysForInlineTable(ctx, keys, node.value) : node.value.type === "TOMLArray" && verifyDuplicateKeysForArray(ctx, keys, node.value);
    }
    function verifyDuplicateKeysForInlineTable(ctx, defineKeys, node) {
      for (let body of node.body)
        verifyDuplicateKeysForKeyValue(ctx, defineKeys, body);
    }
    function verifyDuplicateKeysForArray(ctx, defineKeys, node) {
      let keys = defineKeys;
      for (let index = 0; index < node.elements.length; index++) {
        let element = node.elements[index], defineKey = keys.get(index);
        defineKey ? ctx.reportParseError("dupe-keys", getAfterNode(element, defineKey.node)) : (defineKey = {
          value: 0,
          node: element,
          keys: /* @__PURE__ */ new Map()
        }, defineKeys.set(index, defineKey), element.type === "TOMLInlineTable" ? verifyDuplicateKeysForInlineTable(ctx, defineKey.keys, element) : element.type === "TOMLArray" && verifyDuplicateKeysForArray(ctx, defineKey.keys, element));
      }
    }
    function getAfterNode(a, b) {
      return a.range[0] <= b.range[0] ? b : a;
    }
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/toml-parser/context.js
var require_context = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/toml-parser/context.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: !0 });
    exports.Context = void 0;
    var errors_1 = require_errors(), tokenizer_1 = require_tokenizer2(), keys_resolver_1 = require_keys_resolver(), Context = class {
      constructor(data) {
        this.tokens = [], this.comments = [], this.back = null, this.stateStack = [], this.needNewLine = !1, this.needSameLine = !1, this.currToken = null, this.prevToken = null, this.valueContainerStack = [], this.tokenizer = new tokenizer_1.Tokenizer(data.text, data.parserOptions), this.topLevelTable = data.topLevelTable, this.table = data.topLevelTable, this.keysResolver = new keys_resolver_1.KeysResolver(this);
      }
      /**
       * Get the next token.
       */
      nextToken(option) {
        if (this.prevToken = this.currToken, this.back ? (this.currToken = this.back, this.back = null) : this.currToken = this._nextTokenFromTokenizer(option), (this.needNewLine || this.needSameLine || option?.needSameLine) && this.prevToken && this.currToken)
          if (this.prevToken.loc.end.line === this.currToken.loc.start.line) {
            if (this.needNewLine)
              return this.reportParseError("missing-newline", this.currToken);
          } else {
            let needSameLine = this.needSameLine || option?.needSameLine;
            if (needSameLine)
              return this.reportParseError(needSameLine, this.currToken);
          }
        return this.needNewLine = !1, this.needSameLine = !1, this.currToken;
      }
      _nextTokenFromTokenizer(option) {
        let valuesEnabled = this.tokenizer.valuesEnabled;
        option?.valuesEnabled && (this.tokenizer.valuesEnabled = option.valuesEnabled);
        let token = this.tokenizer.nextToken();
        for (; token && token.type === "Block"; )
          this.comments.push(token), token = this.tokenizer.nextToken();
        return token && this.tokens.push(token), this.tokenizer.valuesEnabled = valuesEnabled, token;
      }
      backToken() {
        if (this.back)
          throw new Error("Illegal state");
        this.back = this.currToken, this.currToken = this.prevToken;
      }
      addValueContainer(valueContainer) {
        this.valueContainerStack.push(valueContainer), this.tokenizer.valuesEnabled = !0;
      }
      consumeValueContainer() {
        let valueContainer = this.valueContainerStack.pop();
        return this.tokenizer.valuesEnabled = this.valueContainerStack.length > 0, valueContainer;
      }
      applyResolveKeyForTable(node) {
        this.keysResolver.applyResolveKeyForTable(node);
      }
      verifyDuplicateKeys() {
        this.keysResolver.verifyDuplicateKeys(this.topLevelTable);
      }
      /**
       * Report an invalid token error.
       */
      reportParseError(code, token) {
        let offset, line, column;
        if (token)
          offset = token.range[0], line = token.loc.start.line, column = token.loc.start.column;
        else {
          offset = this.tokenizer.start;
          let startPos = this.tokenizer.getLocFromIndex(offset);
          line = startPos.line, column = startPos.column;
        }
        throw new errors_1.ParseError(code, offset, line, column);
      }
    };
    exports.Context = Context;
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/toml-parser/index.js
var require_toml_parser = __commonJS({
  "../../../../private/tmp/testdocs-toml-vendor/node_modules/toml-eslint-parser/lib/toml-parser/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: !0 });
    exports.TOMLParser = void 0;
    var internal_utils_1 = require_internal_utils(), parser_options_1 = require_parser_options(), context_1 = require_context(), STATE_FOR_ERROR = {
      VALUE: "missing-value"
    }, STRING_VALUE_STYLE_MAP = {
      BasicString: "basic",
      MultiLineBasicString: "basic",
      LiteralString: "literal",
      MultiLineLiteralString: "literal"
    }, STRING_KEY_STYLE_MAP = {
      BasicString: "basic",
      LiteralString: "literal"
    }, DATETIME_VALUE_KIND_MAP = {
      OffsetDateTime: "offset-date-time",
      LocalDateTime: "local-date-time",
      LocalDate: "local-date",
      LocalTime: "local-time"
    }, TOMLParser2 = class {
      /**
       * Initialize this parser.
       */
      constructor(text, parserOptions) {
        this.text = text, this.parserOptions = parserOptions || {}, this.tomlVersion = (0, parser_options_1.getTOMLVer)(this.parserOptions.tomlVersion);
      }
      /**
       * Parse TOML
       */
      parse() {
        let ast = {
          type: "Program",
          body: [],
          sourceType: "module",
          tokens: [],
          comments: [],
          parent: null,
          range: [0, 0],
          loc: {
            start: {
              line: 1,
              column: 0
            },
            end: {
              line: 1,
              column: 0
            }
          }
        }, node = {
          type: "TOMLTopLevelTable",
          body: [],
          parent: ast,
          range: cloneRange(ast.range),
          loc: cloneLoc(ast.loc)
        };
        ast.body = [node];
        let ctx = new context_1.Context({
          text: this.text,
          parserOptions: this.parserOptions,
          topLevelTable: node
        }), token = ctx.nextToken();
        if (token) {
          for (node.range[0] = token.range[0], node.loc.start = clonePos(token.loc.start); token; ) {
            let state2 = ctx.stateStack.pop() || "TABLE";
            ctx.stateStack.push(...this[state2](token, ctx)), token = ctx.nextToken();
          }
          let state = ctx.stateStack.pop() || "TABLE";
          if (state in STATE_FOR_ERROR)
            return ctx.reportParseError(STATE_FOR_ERROR[state], null);
          ctx.table.type === "TOMLTable" && applyEndLoc(ctx.table, (0, internal_utils_1.last)(ctx.table.body)), applyEndLoc(node, (0, internal_utils_1.last)(node.body));
        }
        ctx.verifyDuplicateKeys(), ast.tokens = ctx.tokens, ast.comments = ctx.comments;
        let endOffset = ctx.tokenizer.end, endPos = ctx.tokenizer.getLocFromIndex(endOffset);
        return ast.range[1] = endOffset, ast.loc.end = {
          line: endPos.line,
          column: endPos.column
        }, ast;
      }
      TABLE(token, ctx) {
        return isBare(token) || isString(token) ? this.processKeyValue(token, ctx.table, ctx) : isLeftBracket(token) ? this.processTable(token, ctx.topLevelTable, ctx) : ctx.reportParseError("unexpected-token", token);
      }
      VALUE(token, ctx) {
        return isString(token) || isMultiLineString(token) ? this.processStringValue(token, ctx) : isNumber(token) ? this.processNumberValue(token, ctx) : isBoolean(token) ? this.processBooleanValue(token, ctx) : isDateTime(token) ? this.processDateTimeValue(token, ctx) : isLeftBracket(token) ? this.processArray(token, ctx) : isLeftBrace(token) ? this.processInlineTable(token, ctx) : ctx.reportParseError("unexpected-token", token);
      }
      processTable(token, topLevelTableNode, ctx) {
        let tableNode = {
          type: "TOMLTable",
          kind: "standard",
          key: null,
          resolvedKey: [],
          body: [],
          parent: topLevelTableNode,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        };
        ctx.table.type === "TOMLTable" && applyEndLoc(ctx.table, (0, internal_utils_1.last)(ctx.table.body)), topLevelTableNode.body.push(tableNode), ctx.table = tableNode;
        let targetToken = ctx.nextToken({
          needSameLine: "invalid-key-value-newline"
        });
        if (isLeftBracket(targetToken)) {
          if (token.range[1] < targetToken.range[0])
            return ctx.reportParseError("invalid-space", targetToken);
          tableNode.kind = "array", targetToken = ctx.nextToken({
            needSameLine: "invalid-key-value-newline"
          });
        }
        if (isRightBracket(targetToken))
          return ctx.reportParseError("missing-key", targetToken);
        if (!targetToken)
          return ctx.reportParseError("unterminated-table-key", null);
        if (targetToken = this.processKeyNode(targetToken, tableNode, ctx).nextToken, !isRightBracket(targetToken))
          return ctx.reportParseError("unterminated-table-key", targetToken);
        if (tableNode.kind === "array") {
          let rightBracket = targetToken;
          if (targetToken = ctx.nextToken({
            needSameLine: "invalid-key-value-newline"
          }), !isRightBracket(targetToken))
            return ctx.reportParseError("unterminated-table-key", targetToken);
          if (rightBracket.range[1] < targetToken.range[0])
            return ctx.reportParseError("invalid-space", targetToken);
        }
        return applyEndLoc(tableNode, targetToken), ctx.applyResolveKeyForTable(tableNode), ctx.needNewLine = !0, [];
      }
      processKeyValue(token, tableNode, ctx) {
        let keyValueNode = {
          type: "TOMLKeyValue",
          key: null,
          value: null,
          parent: tableNode,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        };
        tableNode.body.push(keyValueNode);
        let { nextToken: targetToken } = this.processKeyNode(token, keyValueNode, ctx);
        return isEq(targetToken) ? (ctx.addValueContainer({
          parent: keyValueNode,
          set: (valNode) => (keyValueNode.value = valNode, applyEndLoc(keyValueNode, valNode), ctx.needNewLine = !0, [])
        }), ctx.needSameLine = "invalid-key-value-newline", ["VALUE"]) : ctx.reportParseError("missing-equals-sign", targetToken);
      }
      processKeyNode(token, parent, ctx) {
        let keyNode = {
          type: "TOMLKey",
          keys: [],
          parent,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        };
        parent.key = keyNode;
        let targetToken = token;
        for (; targetToken; ) {
          if (isBare(targetToken))
            this.processBareKey(targetToken, keyNode);
          else if (isString(targetToken))
            this.processStringKey(targetToken, keyNode);
          else
            break;
          if (targetToken = ctx.nextToken({
            needSameLine: "invalid-key-value-newline"
          }), isDot(targetToken))
            targetToken = ctx.nextToken({
              needSameLine: "invalid-key-value-newline"
            });
          else
            break;
        }
        return applyEndLoc(keyNode, (0, internal_utils_1.last)(keyNode.keys)), { keyNode, nextToken: targetToken };
      }
      processBareKey(token, keyNode) {
        let node = {
          type: "TOMLBare",
          name: token.value,
          parent: keyNode,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        };
        keyNode.keys.push(node);
      }
      processStringKey(token, keyNode) {
        let node = {
          type: "TOMLQuoted",
          kind: "string",
          value: token.string,
          style: STRING_KEY_STYLE_MAP[token.type],
          multiline: !1,
          parent: keyNode,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        };
        keyNode.keys.push(node);
      }
      processStringValue(token, ctx) {
        let valueContainer = ctx.consumeValueContainer(), node = {
          type: "TOMLValue",
          kind: "string",
          value: token.string,
          style: STRING_VALUE_STYLE_MAP[token.type],
          multiline: isMultiLineString(token),
          parent: valueContainer.parent,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        };
        return valueContainer.set(node);
      }
      processNumberValue(token, ctx) {
        let valueContainer = ctx.consumeValueContainer(), text = this.text, [startRange, endRange] = token.range, numberString = null, getNumberText = () => numberString ?? (numberString = text.slice(startRange, endRange).replace(/_/g, "")), node;
        return token.type === "Integer" ? node = {
          type: "TOMLValue",
          kind: "integer",
          value: token.number,
          bigint: token.bigint,
          get number() {
            return getNumberText();
          },
          parent: valueContainer.parent,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        } : node = {
          type: "TOMLValue",
          kind: "float",
          value: token.number,
          get number() {
            return getNumberText();
          },
          parent: valueContainer.parent,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        }, valueContainer.set(node);
      }
      processBooleanValue(token, ctx) {
        let valueContainer = ctx.consumeValueContainer(), node = {
          type: "TOMLValue",
          kind: "boolean",
          value: token.boolean,
          parent: valueContainer.parent,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        };
        return valueContainer.set(node);
      }
      processDateTimeValue(token, ctx) {
        let valueContainer = ctx.consumeValueContainer(), node = {
          type: "TOMLValue",
          kind: DATETIME_VALUE_KIND_MAP[token.type],
          value: token.date,
          datetime: token.value,
          parent: valueContainer.parent,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        };
        return valueContainer.set(node);
      }
      processArray(token, ctx) {
        let valueContainer = ctx.consumeValueContainer(), node = {
          type: "TOMLArray",
          elements: [],
          parent: valueContainer.parent,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        }, nextToken = ctx.nextToken({ valuesEnabled: !0 });
        return isRightBracket(nextToken) ? (applyEndLoc(node, nextToken), valueContainer.set(node)) : (ctx.backToken(), this.processArrayValue(node, valueContainer, ctx));
      }
      processArrayValue(node, valueContainer, ctx) {
        return ctx.addValueContainer({
          parent: node,
          set: (valNode) => {
            node.elements.push(valNode);
            let nextToken = ctx.nextToken({ valuesEnabled: !0 }), hasComma = isComma(nextToken);
            return hasComma && (nextToken = ctx.nextToken({ valuesEnabled: !0 })), isRightBracket(nextToken) ? (applyEndLoc(node, nextToken), valueContainer.set(node)) : hasComma ? (ctx.backToken(), this.processArrayValue(node, valueContainer, ctx)) : ctx.reportParseError(nextToken ? "missing-comma" : "unterminated-array", nextToken);
          }
        }), ["VALUE"];
      }
      processInlineTable(token, ctx) {
        let valueContainer = ctx.consumeValueContainer(), node = {
          type: "TOMLInlineTable",
          body: [],
          parent: valueContainer.parent,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        }, needSameLine = this.tomlVersion.gte(1, 1) ? (
          // Line breaks in inline tables are allowed.
          // Added in TOML 1.1
          void 0
        ) : "invalid-inline-table-newline", nextToken = ctx.nextToken({
          needSameLine
        });
        if (nextToken) {
          if (isBare(nextToken) || isString(nextToken))
            return this.processInlineTableKeyValue(nextToken, node, valueContainer, ctx);
          if (isRightBrace(nextToken))
            return applyEndLoc(node, nextToken), valueContainer.set(node);
        }
        return ctx.reportParseError("unexpected-token", nextToken);
      }
      processInlineTableKeyValue(token, inlineTableNode, valueContainer, ctx) {
        let keyValueNode = {
          type: "TOMLKeyValue",
          key: null,
          value: null,
          parent: inlineTableNode,
          range: cloneRange(token.range),
          loc: cloneLoc(token.loc)
        };
        inlineTableNode.body.push(keyValueNode);
        let { nextToken: targetToken } = this.processKeyNode(token, keyValueNode, ctx);
        if (!isEq(targetToken))
          return ctx.reportParseError("missing-equals-sign", targetToken);
        let needSameLine = this.tomlVersion.gte(1, 1) ? (
          // Line breaks in inline tables are allowed.
          // Added in TOML 1.1
          void 0
        ) : "invalid-inline-table-newline";
        return ctx.addValueContainer({
          parent: keyValueNode,
          set: (valNode) => {
            keyValueNode.value = valNode, applyEndLoc(keyValueNode, valNode);
            let nextToken = ctx.nextToken({ needSameLine });
            if (isComma(nextToken)) {
              if (nextToken = ctx.nextToken({ needSameLine }), nextToken && (isBare(nextToken) || isString(nextToken)))
                return this.processInlineTableKeyValue(nextToken, inlineTableNode, valueContainer, ctx);
              if (isRightBrace(nextToken)) {
                if (this.tomlVersion.lt(1, 1))
                  return ctx.reportParseError("invalid-trailing-comma-in-inline-table", nextToken);
              } else
                return ctx.reportParseError(nextToken ? "unexpected-token" : "unterminated-inline-table", nextToken);
            }
            return isRightBrace(nextToken) ? (applyEndLoc(inlineTableNode, nextToken), valueContainer.set(inlineTableNode)) : ctx.reportParseError(nextToken ? "missing-comma" : "unterminated-inline-table", nextToken);
          }
        }), ctx.needSameLine = "invalid-key-value-newline", ["VALUE"];
      }
    };
    exports.TOMLParser = TOMLParser2;
    function isDot(token) {
      return isPunctuator(token) && token.value === ".";
    }
    function isEq(token) {
      return isPunctuator(token) && token.value === "=";
    }
    function isLeftBracket(token) {
      return isPunctuator(token) && token.value === "[";
    }
    function isRightBracket(token) {
      return isPunctuator(token) && token.value === "]";
    }
    function isLeftBrace(token) {
      return isPunctuator(token) && token.value === "{";
    }
    function isRightBrace(token) {
      return isPunctuator(token) && token.value === "}";
    }
    function isComma(token) {
      return isPunctuator(token) && token.value === ",";
    }
    function isPunctuator(token) {
      return !!(token && token.type === "Punctuator");
    }
    function isBare(token) {
      return token.type === "Bare";
    }
    function isString(token) {
      return token.type === "BasicString" || token.type === "LiteralString";
    }
    function isMultiLineString(token) {
      return token.type === "MultiLineBasicString" || token.type === "MultiLineLiteralString";
    }
    function isNumber(token) {
      return token.type === "Integer" || token.type === "Float";
    }
    function isBoolean(token) {
      return token.type === "Boolean";
    }
    function isDateTime(token) {
      return token.type === "OffsetDateTime" || token.type === "LocalDateTime" || token.type === "LocalDate" || token.type === "LocalTime";
    }
    function applyEndLoc(node, child) {
      child && (node.range[1] = child.range[1], node.loc.end = clonePos(child.loc.end));
    }
    function cloneRange(range) {
      return [range[0], range[1]];
    }
    function cloneLoc(loc) {
      return {
        start: clonePos(loc.start),
        end: clonePos(loc.end)
      };
    }
    function clonePos(pos) {
      return {
        line: pos.line,
        column: pos.column
      };
    }
  }
});

// ../../../../private/tmp/testdocs-toml-vendor/entry.mjs
var import_toml_parser = __toESM(require_toml_parser(), 1);

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/smol-toml/dist/error.js
function getLineColFromPtr(string, ptr) {
  let lines = string.slice(0, ptr).split(/\r\n|\n|\r/g);
  return [lines.length, lines.pop().length + 1];
}
function makeCodeBlock(string, line, column) {
  let lines = string.split(/\r\n|\n|\r/g), codeblock = "", numberLen = (Math.log10(line + 1) | 0) + 1;
  for (let i = line - 1; i <= line + 1; i++) {
    let l = lines[i - 1];
    l && (codeblock += i.toString().padEnd(numberLen, " "), codeblock += ":  ", codeblock += l, codeblock += `
`, i === line && (codeblock += " ".repeat(numberLen + column + 2), codeblock += `^
`));
  }
  return codeblock;
}
var TomlError = class extends Error {
  line;
  column;
  codeblock;
  constructor(message, options) {
    let [line, column] = getLineColFromPtr(options.toml, options.ptr), codeblock = makeCodeBlock(options.toml, line, column);
    super(`Invalid TOML document: ${message}

${codeblock}`, options), this.line = line, this.column = column, this.codeblock = codeblock;
  }
};

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/smol-toml/dist/util.js
function isEscaped(str, ptr) {
  let i = 0;
  for (; str[ptr - ++i] === "\\"; )
    ;
  return --i && i % 2;
}
function indexOfNewline(str, start = 0, end = str.length) {
  let idx = str.indexOf(`
`, start);
  return str[idx - 1] === "\r" && idx--, idx <= end ? idx : -1;
}
function skipComment(str, ptr) {
  for (let i = ptr; i < str.length; i++) {
    let c = str[i];
    if (c === `
`)
      return i;
    if (c === "\r" && str[i + 1] === `
`)
      return i + 1;
    if (c < " " && c !== "	" || c === "\x7F")
      throw new TomlError("control characters are not allowed in comments", {
        toml: str,
        ptr
      });
  }
  return str.length;
}
function skipVoid(str, ptr, banNewLines, banComments) {
  let c;
  for (; (c = str[ptr]) === " " || c === "	" || !banNewLines && (c === `
` || c === "\r" && str[ptr + 1] === `
`); )
    ptr++;
  return banComments || c !== "#" ? ptr : skipVoid(str, skipComment(str, ptr), banNewLines);
}
function skipUntil(str, ptr, sep, end, banNewLines = !1) {
  if (!end)
    return ptr = indexOfNewline(str, ptr), ptr < 0 ? str.length : ptr;
  for (let i = ptr; i < str.length; i++) {
    let c = str[i];
    if (c === "#")
      i = indexOfNewline(str, i);
    else {
      if (c === sep)
        return i + 1;
      if (c === end || banNewLines && (c === `
` || c === "\r" && str[i + 1] === `
`))
        return i;
    }
  }
  throw new TomlError("cannot find end of structure", {
    toml: str,
    ptr
  });
}
function getStringEnd(str, seek) {
  let first = str[seek], target = first === str[seek + 1] && str[seek + 1] === str[seek + 2] ? str.slice(seek, seek + 3) : first;
  seek += target.length - 1;
  do
    seek = str.indexOf(target, ++seek);
  while (seek > -1 && first !== "'" && isEscaped(str, seek));
  return seek > -1 && (seek += target.length, target.length > 1 && (str[seek] === first && seek++, str[seek] === first && seek++)), seek;
}

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/smol-toml/dist/date.js
var DATE_TIME_RE = /^(\d{4}-\d{2}-\d{2})?[T ]?(?:(\d{2}):\d{2}(?::\d{2}(?:\.\d+)?)?)?(Z|[-+]\d{2}:\d{2})?$/i, TomlDate = class _TomlDate extends Date {
  #hasDate = !1;
  #hasTime = !1;
  #offset = null;
  constructor(date) {
    let hasDate = !0, hasTime = !0, offset = "Z";
    if (typeof date == "string") {
      let match = date.match(DATE_TIME_RE);
      match ? (match[1] || (hasDate = !1, date = `0000-01-01T${date}`), hasTime = !!match[2], hasTime && date[10] === " " && (date = date.replace(" ", "T")), match[2] && +match[2] > 23 ? date = "" : (offset = match[3] || null, date = date.toUpperCase(), !offset && hasTime && (date += "Z"))) : date = "";
    }
    super(date), isNaN(this.getTime()) || (this.#hasDate = hasDate, this.#hasTime = hasTime, this.#offset = offset);
  }
  isDateTime() {
    return this.#hasDate && this.#hasTime;
  }
  isLocal() {
    return !this.#hasDate || !this.#hasTime || !this.#offset;
  }
  isDate() {
    return this.#hasDate && !this.#hasTime;
  }
  isTime() {
    return this.#hasTime && !this.#hasDate;
  }
  isValid() {
    return this.#hasDate || this.#hasTime;
  }
  toISOString() {
    let iso = super.toISOString();
    if (this.isDate())
      return iso.slice(0, 10);
    if (this.isTime())
      return iso.slice(11, 23);
    if (this.#offset === null)
      return iso.slice(0, -1);
    if (this.#offset === "Z")
      return iso;
    let offset = +this.#offset.slice(1, 3) * 60 + +this.#offset.slice(4, 6);
    return offset = this.#offset[0] === "-" ? offset : -offset, new Date(this.getTime() - offset * 6e4).toISOString().slice(0, -1) + this.#offset;
  }
  static wrapAsOffsetDateTime(jsDate, offset = "Z") {
    let date = new _TomlDate(jsDate);
    return date.#offset = offset, date;
  }
  static wrapAsLocalDateTime(jsDate) {
    let date = new _TomlDate(jsDate);
    return date.#offset = null, date;
  }
  static wrapAsLocalDate(jsDate) {
    let date = new _TomlDate(jsDate);
    return date.#hasTime = !1, date.#offset = null, date;
  }
  static wrapAsLocalTime(jsDate) {
    let date = new _TomlDate(jsDate);
    return date.#hasDate = !1, date.#offset = null, date;
  }
};

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/smol-toml/dist/primitive.js
var INT_REGEX = /^((0x[0-9a-fA-F](_?[0-9a-fA-F])*)|(([+-]|0[ob])?\d(_?\d)*))$/, FLOAT_REGEX = /^[+-]?\d(_?\d)*(\.\d(_?\d)*)?([eE][+-]?\d(_?\d)*)?$/, LEADING_ZERO = /^[+-]?0[0-9_]/, ESCAPE_REGEX = /^[0-9a-f]{2,8}$/i, ESC_MAP = {
  b: "\b",
  t: "	",
  n: `
`,
  f: "\f",
  r: "\r",
  e: "\x1B",
  '"': '"',
  "\\": "\\"
};
function parseString(str, ptr = 0, endPtr = str.length) {
  let isLiteral = str[ptr] === "'", isMultiline = str[ptr++] === str[ptr] && str[ptr] === str[ptr + 1];
  isMultiline && (endPtr -= 2, str[ptr += 2] === "\r" && ptr++, str[ptr] === `
` && ptr++);
  let tmp = 0, isEscape, parsed = "", sliceStart = ptr;
  for (; ptr < endPtr - 1; ) {
    let c = str[ptr++];
    if (c === `
` || c === "\r" && str[ptr] === `
`) {
      if (!isMultiline)
        throw new TomlError("newlines are not allowed in strings", {
          toml: str,
          ptr: ptr - 1
        });
    } else if (c < " " && c !== "	" || c === "\x7F")
      throw new TomlError("control characters are not allowed in strings", {
        toml: str,
        ptr: ptr - 1
      });
    if (isEscape) {
      if (isEscape = !1, c === "x" || c === "u" || c === "U") {
        let code = str.slice(ptr, ptr += c === "x" ? 2 : c === "u" ? 4 : 8);
        if (!ESCAPE_REGEX.test(code))
          throw new TomlError("invalid unicode escape", {
            toml: str,
            ptr: tmp
          });
        try {
          parsed += String.fromCodePoint(parseInt(code, 16));
        } catch {
          throw new TomlError("invalid unicode escape", {
            toml: str,
            ptr: tmp
          });
        }
      } else if (isMultiline && (c === `
` || c === " " || c === "	" || c === "\r")) {
        if (ptr = skipVoid(str, ptr - 1, !0), str[ptr] !== `
` && str[ptr] !== "\r")
          throw new TomlError("invalid escape: only line-ending whitespace may be escaped", {
            toml: str,
            ptr: tmp
          });
        ptr = skipVoid(str, ptr);
      } else if (c in ESC_MAP)
        parsed += ESC_MAP[c];
      else
        throw new TomlError("unrecognized escape sequence", {
          toml: str,
          ptr: tmp
        });
      sliceStart = ptr;
    } else !isLiteral && c === "\\" && (tmp = ptr - 1, isEscape = !0, parsed += str.slice(sliceStart, tmp));
  }
  return parsed + str.slice(sliceStart, endPtr - 1);
}
function parseValue(value, toml, ptr, integersAsBigInt) {
  if (value === "true")
    return !0;
  if (value === "false")
    return !1;
  if (value === "-inf")
    return -1 / 0;
  if (value === "inf" || value === "+inf")
    return 1 / 0;
  if (value === "nan" || value === "+nan" || value === "-nan")
    return NaN;
  if (value === "-0")
    return integersAsBigInt ? 0n : 0;
  let isInt = INT_REGEX.test(value);
  if (isInt || FLOAT_REGEX.test(value)) {
    if (LEADING_ZERO.test(value))
      throw new TomlError("leading zeroes are not allowed", {
        toml,
        ptr
      });
    value = value.replace(/_/g, "");
    let numeric = +value;
    if (isNaN(numeric))
      throw new TomlError("invalid number", {
        toml,
        ptr
      });
    if (isInt) {
      if ((isInt = !Number.isSafeInteger(numeric)) && !integersAsBigInt)
        throw new TomlError("integer value cannot be represented losslessly", {
          toml,
          ptr
        });
      (isInt || integersAsBigInt === !0) && (numeric = BigInt(value));
    }
    return numeric;
  }
  let date = new TomlDate(value);
  if (!date.isValid())
    throw new TomlError("invalid value", {
      toml,
      ptr
    });
  return date;
}

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/smol-toml/dist/extract.js
function sliceAndTrimEndOf(str, startPtr, endPtr) {
  let value = str.slice(startPtr, endPtr), commentIdx = value.indexOf("#");
  return commentIdx > -1 && (skipComment(str, commentIdx), value = value.slice(0, commentIdx)), [value.trimEnd(), commentIdx];
}
function extractValue(str, ptr, end, depth, integersAsBigInt) {
  if (depth === 0)
    throw new TomlError("document contains excessively nested structures. aborting.", {
      toml: str,
      ptr
    });
  let c = str[ptr];
  if (c === "[" || c === "{") {
    let [value, endPtr2] = c === "[" ? parseArray(str, ptr, depth, integersAsBigInt) : parseInlineTable(str, ptr, depth, integersAsBigInt);
    if (end) {
      if (endPtr2 = skipVoid(str, endPtr2), str[endPtr2] === ",")
        endPtr2++;
      else if (str[endPtr2] !== end)
        throw new TomlError("expected comma or end of structure", {
          toml: str,
          ptr: endPtr2
        });
    }
    return [value, endPtr2];
  }
  let endPtr;
  if (c === '"' || c === "'") {
    endPtr = getStringEnd(str, ptr);
    let parsed = parseString(str, ptr, endPtr);
    if (end) {
      if (endPtr = skipVoid(str, endPtr), str[endPtr] && str[endPtr] !== "," && str[endPtr] !== end && str[endPtr] !== `
` && str[endPtr] !== "\r")
        throw new TomlError("unexpected character encountered", {
          toml: str,
          ptr: endPtr
        });
      endPtr += +(str[endPtr] === ",");
    }
    return [parsed, endPtr];
  }
  endPtr = skipUntil(str, ptr, ",", end);
  let slice = sliceAndTrimEndOf(str, ptr, endPtr - +(str[endPtr - 1] === ","));
  if (!slice[0])
    throw new TomlError("incomplete key-value declaration: no value specified", {
      toml: str,
      ptr
    });
  return end && slice[1] > -1 && (endPtr = skipVoid(str, ptr + slice[1]), endPtr += +(str[endPtr] === ",")), [
    parseValue(slice[0], str, ptr, integersAsBigInt),
    endPtr
  ];
}

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/smol-toml/dist/struct.js
var KEY_PART_RE = /^[a-zA-Z0-9-_]+[ \t]*$/;
function parseKey(str, ptr, end = "=") {
  let dot = ptr - 1, parsed = [], endPtr = str.indexOf(end, ptr);
  if (endPtr < 0)
    throw new TomlError("incomplete key-value: cannot find end of key", {
      toml: str,
      ptr
    });
  do {
    let c = str[ptr = ++dot];
    if (c !== " " && c !== "	")
      if (c === '"' || c === "'") {
        if (c === str[ptr + 1] && c === str[ptr + 2])
          throw new TomlError("multiline strings are not allowed in keys", {
            toml: str,
            ptr
          });
        let eos = getStringEnd(str, ptr);
        if (eos < 0)
          throw new TomlError("unfinished string encountered", {
            toml: str,
            ptr
          });
        dot = str.indexOf(".", eos);
        let strEnd = str.slice(eos, dot < 0 || dot > endPtr ? endPtr : dot), newLine = indexOfNewline(strEnd);
        if (newLine > -1)
          throw new TomlError("newlines are not allowed in keys", {
            toml: str,
            ptr: ptr + dot + newLine
          });
        if (strEnd.trimStart())
          throw new TomlError("found extra tokens after the string part", {
            toml: str,
            ptr: eos
          });
        if (endPtr < eos && (endPtr = str.indexOf(end, eos), endPtr < 0))
          throw new TomlError("incomplete key-value: cannot find end of key", {
            toml: str,
            ptr
          });
        parsed.push(parseString(str, ptr, eos));
      } else {
        dot = str.indexOf(".", ptr);
        let part = str.slice(ptr, dot < 0 || dot > endPtr ? endPtr : dot);
        if (!KEY_PART_RE.test(part))
          throw new TomlError("only letter, numbers, dashes and underscores are allowed in keys", {
            toml: str,
            ptr
          });
        parsed.push(part.trimEnd());
      }
  } while (dot + 1 && dot < endPtr);
  return [parsed, skipVoid(str, endPtr + 1, !0, !0)];
}
function parseInlineTable(str, ptr, depth, integersAsBigInt) {
  let res = {}, seen = /* @__PURE__ */ new Set(), c;
  for (ptr++; (c = str[ptr++]) !== "}" && c; ) {
    if (c === ",")
      throw new TomlError("expected value, found comma", {
        toml: str,
        ptr: ptr - 1
      });
    if (c === "#")
      ptr = skipComment(str, ptr);
    else if (c !== " " && c !== "	" && c !== `
` && c !== "\r") {
      let k, t = res, hasOwn = !1, [key, keyEndPtr] = parseKey(str, ptr - 1);
      for (let i = 0; i < key.length; i++) {
        if (i && (t = hasOwn ? t[k] : t[k] = {}), k = key[i], (hasOwn = Object.hasOwn(t, k)) && (typeof t[k] != "object" || seen.has(t[k])))
          throw new TomlError("trying to redefine an already defined value", {
            toml: str,
            ptr
          });
        !hasOwn && k === "__proto__" && Object.defineProperty(t, k, { enumerable: !0, configurable: !0, writable: !0 });
      }
      if (hasOwn)
        throw new TomlError("trying to redefine an already defined value", {
          toml: str,
          ptr
        });
      let [value, valueEndPtr] = extractValue(str, keyEndPtr, "}", depth - 1, integersAsBigInt);
      seen.add(value), t[k] = value, ptr = valueEndPtr;
    }
  }
  if (!c)
    throw new TomlError("unfinished table encountered", {
      toml: str,
      ptr
    });
  return [res, ptr];
}
function parseArray(str, ptr, depth, integersAsBigInt) {
  let res = [], c;
  for (ptr++; (c = str[ptr++]) !== "]" && c; ) {
    if (c === ",")
      throw new TomlError("expected value, found comma", {
        toml: str,
        ptr: ptr - 1
      });
    if (c === "#")
      ptr = skipComment(str, ptr);
    else if (c !== " " && c !== "	" && c !== `
` && c !== "\r") {
      let e = extractValue(str, ptr - 1, "]", depth - 1, integersAsBigInt);
      res.push(e[0]), ptr = e[1];
    }
  }
  if (!c)
    throw new TomlError("unfinished array encountered", {
      toml: str,
      ptr
    });
  return [res, ptr];
}

// ../../../../private/tmp/testdocs-toml-vendor/node_modules/smol-toml/dist/parse.js
function peekTable(key, table, meta, type) {
  let t = table, m = meta, k, hasOwn = !1, state;
  for (let i = 0; i < key.length; i++) {
    if (i) {
      if (t = hasOwn ? t[k] : t[k] = {}, m = (state = m[k]).c, type === 0 && (state.t === 1 || state.t === 2))
        return null;
      if (state.t === 2) {
        let l = t.length - 1;
        t = t[l], m = m[l].c;
      }
    }
    if (k = key[i], (hasOwn = Object.hasOwn(t, k)) && m[k]?.t === 0 && m[k]?.d)
      return null;
    hasOwn || (k === "__proto__" && (Object.defineProperty(t, k, { enumerable: !0, configurable: !0, writable: !0 }), Object.defineProperty(m, k, { enumerable: !0, configurable: !0, writable: !0 })), m[k] = {
      t: i < key.length - 1 && type === 2 ? 3 : type,
      d: !1,
      i: 0,
      c: {}
    });
  }
  if (state = m[k], state.t !== type && !(type === 1 && state.t === 3) || (type === 2 && (state.d || (state.d = !0, t[k] = []), t[k].push(t = {}), state.c[state.i++] = state = { t: 1, d: !1, i: 0, c: {} }), state.d))
    return null;
  if (state.d = !0, type === 1)
    t = hasOwn ? t[k] : t[k] = {};
  else if (type === 0 && hasOwn)
    return null;
  return [k, t, state.c];
}
function parse(toml, { maxDepth = 1e3, integersAsBigInt } = {}) {
  let res = {}, meta = {}, tbl = res, m = meta;
  for (let ptr = skipVoid(toml, 0); ptr < toml.length; ) {
    if (toml[ptr] === "[") {
      let isTableArray = toml[++ptr] === "[", k = parseKey(toml, ptr += +isTableArray, "]");
      if (isTableArray) {
        if (toml[k[1] - 1] !== "]")
          throw new TomlError("expected end of table declaration", {
            toml,
            ptr: k[1] - 1
          });
        k[1]++;
      }
      let p = peekTable(
        k[0],
        res,
        meta,
        isTableArray ? 2 : 1
        /* Type.EXPLICIT */
      );
      if (!p)
        throw new TomlError("trying to redefine an already defined table or value", {
          toml,
          ptr
        });
      m = p[2], tbl = p[1], ptr = k[1];
    } else {
      let k = parseKey(toml, ptr), p = peekTable(
        k[0],
        tbl,
        m,
        0
        /* Type.DOTTED */
      );
      if (!p)
        throw new TomlError("trying to redefine an already defined table or value", {
          toml,
          ptr
        });
      let v = extractValue(toml, k[1], void 0, maxDepth, integersAsBigInt);
      p[1][p[0]] = v[0], ptr = v[1];
    }
    if (ptr = skipVoid(toml, ptr, !0), toml[ptr] && toml[ptr] !== `
` && toml[ptr] !== "\r")
      throw new TomlError("each key-value declaration must be followed by an end-of-line", {
        toml,
        ptr
      });
    ptr = skipVoid(toml, ptr);
  }
  return res;
}

// ../../../../private/tmp/testdocs-toml-vendor/entry.mjs
var parseTomlAst = (source) => new import_toml_parser.TOMLParser(source, { tomlVersion: "1.0" }).parse();
export {
  parse as parseToml,
  parseTomlAst
};
/*! Bundled license information:

smol-toml/dist/error.js:
smol-toml/dist/util.js:
smol-toml/dist/date.js:
smol-toml/dist/primitive.js:
smol-toml/dist/extract.js:
smol-toml/dist/struct.js:
smol-toml/dist/parse.js:
smol-toml/dist/stringify.js:
smol-toml/dist/index.js:
  (*!
   * Copyright (c) Squirrel Chat et al., All rights reserved.
   * SPDX-License-Identifier: BSD-3-Clause
   *
   * Redistribution and use in source and binary forms, with or without
   * modification, are permitted provided that the following conditions are met:
   *
   * 1. Redistributions of source code must retain the above copyright notice, this
   *    list of conditions and the following disclaimer.
   * 2. Redistributions in binary form must reproduce the above copyright notice,
   *    this list of conditions and the following disclaimer in the
   *    documentation and/or other materials provided with the distribution.
   * 3. Neither the name of the copyright holder nor the names of its contributors
   *    may be used to endorse or promote products derived from this software without
   *    specific prior written permission.
   *
   * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
   * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
   * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
   * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
   * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
   * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
   * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
   * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
   * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
   * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
   *)
*/
