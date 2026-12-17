// Run on macOS with swift scripts/check-fonts.swift. This checks direct coverage,
// excluding fallback fonts. Verify the final rendering separately in Chrome.
import CoreText

let symbols = Array("ɑæʌɔəɚɝɛɪʊʃʒθðŋɹɾˈˌː".utf16)
for family in ["Arial", "Helvetica", "Times New Roman", "Georgia", "Verdana", "Helvetica Neue"] {
    let font = CTFontCreateWithName(family as CFString, 16, nil)
    var glyphs = [CGGlyph](repeating: 0, count: symbols.count)
    _ = CTFontGetGlyphsForCharacters(font, symbols, &glyphs, symbols.count)
    let missing = zip(symbols, glyphs).filter { $1 == 0 }.map { $0.0 }
    let result = missing.isEmpty ? "complete" : "missing " + String(decoding: missing, as: UTF16.self)
    print(CTFontCopyFullName(font), result)
}
