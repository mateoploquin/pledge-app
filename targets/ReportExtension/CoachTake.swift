import DeviceActivity
import SwiftUI

#if !PLEDGE_PREVIEW
extension DeviceActivityReport.Context {
  /// The coach's first look (Paper 07, "Coach D · Max, one continuous take"):
  /// the mirror's squares story (one square, one hour: a week, a month, a
  /// year, a life), then the squares gather into the sun and Max says the
  /// years (owner, 20 Nov 2026).
  static let coachTake = Self("coachTake")
}
#endif

/// Last week's Screen Time. Nothing here leaves the extension.
struct CoachTakeModel {
  var total: TimeInterval = 0
  var style = ReportStyle.load()
}

#if !PLEDGE_PREVIEW
struct CoachTakeReport: DeviceActivityReportScene {
  let context: DeviceActivityReport.Context = .coachTake
  let content: (CoachTakeModel) -> CoachTakeView

  func makeConfiguration(representing data: DeviceActivityResults<DeviceActivityData>) async -> CoachTakeModel {
    var model = CoachTakeModel()
    for await device in data {
      for await segment in device.activitySegments {
        model.total += segment.totalActivityDuration
      }
    }
    return model
  }
}
#endif

// MARK: - The script

/// The take's timings in seconds from the moment the report appears. Keep
/// TAKE_MS in src/screens/coach/coach-take.ts equal to `end` × 1000.
enum Take {
  /// Steve's three dots hold for a second where the app's dots were (so the
  /// app can let go of its own without a gap, owner 23 Nov 2026: no lag),
  /// then run into the corner of the squares box and become the first hours
  /// (owner, 21 Nov 2026), handing over to the story's own squares, which
  /// start growing at 2.3 s in coach mode.
  static let dotsRun = (start: 1.3, duration: 0.9)
  static let dotsHandOver = (start: 2.25, duration: 0.35)
  /// Steve says each beat (owner, 21 Nov 2026: "as if it's the agent
  /// speaking"), when SocialCutView would have shown its words: its own
  /// timings plus the coach's extra second before the first square.
  static let lineWeek = 3.9
  static let lineMonth = 9.85
  /// "This year?", a pause, then the number (owner, 21 Nov 2026).
  static let lineYear = 15.8
  static let lineYearDays = 17.7
  /// The life floods the screen (from 18.7 s): Steve says nothing over it.
  static let lineQuiet = 19.8
  /// The story is done pulling back the life at 25.95 s (5.8 + 5.95 + 5.95
  /// + 7.25, plus 1 s); a breath, then every square gathers into the sun.
  static let gather = (start: 28.0, duration: 1.4)
  static let lineDamn = 29.6
  /// "Over your life," … "that's 17" … "years." and a pen line draws under
  /// "17 years", then "Just on your phone." (owner, 23 Nov 2026). Ivory only.
  static let lineYears = 31.4
  static let yearsCount = 32.9
  static let yearsWord = 34.3
  static let yearsUnderline = (start: 35.0, duration: 0.7)
  static let yearsPhone = 36.5
  static let lineCalm = 39.2
  static let end = 41.4
}

/// Where things sit. Same numbers as LAYOUT in src/screens/coach/coach-take.ts,
/// so the app's sun and dots line up with the extension's to the point.
enum TakeLayout {
  /// The sun's centre, as a share of the screen's height.
  static let sunY: CGFloat = 0.30
  static let sunSize: CGFloat = 92
  /// The three dots: 22 pt, 38 pt apart, centre to centre.
  static let dotSize: CGFloat = 22
  static let dotStep: CGFloat = 38
  /// The lines start this far under the sun's centre.
  static let linesBelowSun: CGFloat = 160
  /// The story's squares box (160 tall, under its 8 pt top padding and the
  /// caption, about 24 pt) is centred on the sun, so they gather straight
  /// into it: 8 + 24 + 80.
  static let storyTopAboveSun: CGFloat = 112
  static let storyHeight: CGFloat = 440
}

/// A line in Inter Medium with bold and orange parts.
func takeLine(_ parts: [(String, TakeEmphasis)]) -> AttributedString {
  var out = AttributedString()
  for (s, e) in parts {
    var a = AttributedString(s)
    switch e {
    case .plain: a.font = .custom("Inter-Medium", size: 28)
    case .bold: a.font = .custom("Inter-SemiBold", size: 28)
    case .hot:
      a.font = .custom("Inter-SemiBold", size: 28)
      a.foregroundColor = Color(red: 0xED / 255, green: 0x60 / 255, blue: 0x2A / 255)
    }
    out.append(a)
  }
  return out
}

enum TakeEmphasis { case plain, bold, hot }

/// What Steve says over the squares and once they're his, like a friend would.
struct TakeScript {
  let week: AttributedString
  let month: AttributedString
  let year: AttributedString
  let yearDays: AttributedString
  let damn: AttributedString
  /// "17" and "years" (or "8" and "months"), said in two breaths.
  let lifeValue: String
  let lifeUnit: String
  let calm: AttributedString
  /// Last week's hours, for the size of the first squares.
  let weekHours: Int

  init(_ m: CoachTakeModel) {
    // Same pace as the story above it (SocialCutView): last week over 7
    // days, or the average when Screen Time has nothing yet.
    let perDay = m.total == 0 ? averageDayHours : m.total / 3600 / 7
    let life = lifeParts(perDay)
    let w = hoursParts(perDay * 7), mo = daysParts(perDay * 30), y = daysParts(perDay * 365)
    weekHours = max(1, Int((perDay * 7).rounded()))
    week = m.total == 0
      ? takeLine([("Nothing here yet. Most people do ", .plain), ("\(w.value) \(w.unit)", .bold), (" a week.", .plain)])
      : takeLine([("So, this week you spent ", .plain), ("\(w.value) \(w.unit)", .bold), (" on your phone.", .plain)])
    month = takeLine([("Keep that up and it's ", .plain), ("\(mo.value) \(mo.unit)", .bold), (" this month.", .plain)])
    year = takeLine([("This year?", .plain)])
    yearDays = takeLine([("\(y.value) \(y.unit).", .bold)])
    damn = takeLine([("Damn.", .plain)])
    lifeValue = "\(life.value)"
    lifeUnit = life.unit
    calm = takeLine([("Hey, don't panic. That's why I'm here.", .plain)])
  }
}

private func ease(_ x: Double) -> Double {
  let t = min(max(x, 0), 1)
  return t < 0.5 ? 4 * t * t * t : 1 - pow(-2 * t + 2, 3) / 2
}

/// The coach's take: the squares story, the gather into the sun, Max's words.
struct CoachTakeView: View {
  let model: CoachTakeModel
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var start = Date()

  private var cream: Color { model.style.textColor }

  var body: some View {
    let script = TakeScript(model)
    GeometryReader { geo in
      // Where the app puts its sun: 30% down the whole screen. This view
      // may be laid out inside the safe area (it is, in the app's preview
      // and the extension alike: 32 pt low on 23 Nov 2026), so measure from
      // the full screen and step back by the top inset.
      let screenHeight = geo.size.height + geo.safeAreaInsets.top + geo.safeAreaInsets.bottom
      let c = CGPoint(x: geo.size.width / 2, y: screenHeight * TakeLayout.sunY - geo.safeAreaInsets.top)
      TimelineView(.animation(paused: false)) { tl in
        let t = tl.date.timeIntervalSince(start)
        let g = progress(t, Take.gather)
        ZStack(alignment: .topLeading) {
          // The squares: the mirror's own story, gathering into the sun at the end.
          SocialCutView(model: SocialCutModel(total: model.total), coach: true)
            .frame(width: geo.size.width - 48, height: TakeLayout.storyHeight)
            .scaleEffect(1 - 0.98 * g,
                         anchor: UnitPoint(x: 0.5, y: TakeLayout.storyTopAboveSun / TakeLayout.storyHeight))
            .opacity(1 - g)
            .position(x: c.x, y: c.y - TakeLayout.storyTopAboveSun + TakeLayout.storyHeight / 2)

          Canvas { ctx, _ in
            // Steve's three dots, handed over from the app, run into the
            // corner of the squares box and turn into the first hours.
            let left = 1 - progress(t, Take.dotsHandOver)
            if left > 0 {
              let m = progress(t, Take.dotsRun)
              let (step, top) = firstSquares(width: geo.size.width - 48, center: c, hours: script.weekHours)
              let side = max(4, step - max(1, (step * 0.15).rounded()))
              for k in 0..<3 {
                let from = CGPoint(x: c.x + CGFloat(k - 1) * TakeLayout.dotStep, y: c.y)
                let to = CGPoint(x: 24 + step * (CGFloat(k) + 0.5), y: top + step * 0.5)
                // Each dot leaves a moment after the one before it.
                let mk = reduceMotion ? m : ease((t - Take.dotsRun.start - Double(k) * 0.08) / Take.dotsRun.duration)
                let p = CGPoint(x: from.x + (to.x - from.x) * mk, y: from.y + (to.y - from.y) * mk)
                let size = TakeLayout.dotSize + (side - TakeLayout.dotSize) * mk
                let corner = size / 2 + (min(2, size * 0.1) - size / 2) * mk
                var d = ctx
                d.opacity = left
                d.fill(Path(roundedRect: CGRect(x: p.x - size / 2, y: p.y - size / 2, width: size, height: size),
                            cornerRadius: corner),
                       with: .color(cream))
              }
            }
            // The sun forms as the squares arrive: Max, drawn as the app draws him.
            if g > 0 { drawSun(ctx, at: c, alpha: g, scale: 0.4 + 0.6 * g) }
          }
          .allowsHitTesting(false)

          lines(script, t)
            .frame(width: geo.size.width - 48)
            .position(x: c.x, y: c.y + TakeLayout.linesBelowSun + 60)
        }
      }
    }
    .onAppear { start = Date() }
  }

  /// The week's square step and the squares box's top, as SocialCutView's
  /// Pile lays out its first beat: a near-square of the week's hours in a
  /// box `width` × 160, at least 6 across and down, whole points, 5 at least.
  private func firstSquares(width: CGFloat, center c: CGPoint, hours: Int) -> (CGFloat, CGFloat) {
    let cols = Int(Double(hours).squareRoot().rounded(.up))
    let rows = Int((Double(hours) / Double(max(cols, 1))).rounded(.up))
    let fit = min(Double(width) / Double(max(cols, 6)), 160 / Double(max(rows, 6)))
    let step = CGFloat(max(fit.rounded(.down), 5))
    // The box starts under the story's 8 pt padding and its caption.
    let top = c.y - TakeLayout.storyTopAboveSun + 32
    return (step, top)
  }

  /// A step's progress at time t: eased, or a cut with Reduce Motion.
  private func progress(_ t: Double, _ s: (start: Double, duration: Double)) -> Double {
    if reduceMotion { return t >= s.start ? 1 : 0 }
    return ease((t - s.start) / s.duration)
  }

  private func drawSun(_ ctx: GraphicsContext, at c: CGPoint, alpha: Double, scale: CGFloat) {
    var g = ctx
    g.opacity = alpha
    // The logo's sun: a flat ivory disc in a quiet warm halo. Same stops as
    // MaxGlow in src/screens/coach/max.tsx.
    let glowR: CGFloat = 120 * scale
    let peach = Color(red: 1, green: 0.89, blue: 0.77)
    let solar = Color(red: 0xED / 255, green: 0x60 / 255, blue: 0x2A / 255)
    g.fill(Path(ellipseIn: CGRect(x: c.x - glowR, y: c.y - glowR, width: glowR * 2, height: glowR * 2)),
           with: .radialGradient(
             Gradient(stops: [
               .init(color: peach.opacity(0.3), location: 0.3),
               .init(color: solar.opacity(0.14), location: 0.5),
               .init(color: solar.opacity(0.04), location: 0.78),
               .init(color: .clear, location: 1),
             ]), center: c, startRadius: 0, endRadius: glowR))
    let r = TakeLayout.sunSize / 2 * scale
    g.fill(Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: r * 2, height: r * 2)),
           with: .color(Color(red: 0xF8 / 255, green: 0xF0 / 255, blue: 0xE6 / 255)))
  }

  /// One line at a time: the one before drifts up and fades out completely,
  /// then the next fades in (owner, 20 Nov 2026: no lingering ghost).
  @ViewBuilder
  private func lines(_ s: TakeScript, _ t: Double) -> some View {
    let all = [(Take.lineWeek, s.week), (Take.lineMonth, s.month), (Take.lineYear, s.year), (Take.lineYearDays, s.yearDays),
               (Take.lineQuiet, AttributedString("")),
               (Take.lineDamn, s.damn), (Take.lineYears, AttributedString("")), (Take.lineCalm, s.calm)]
    let now = all.lastIndex { t >= $0.0 }
    ZStack(alignment: .top) {
      ForEach(Array(all.enumerated()), id: \.offset) { i, line in
        let shown = now == i
        let gone = now.map { $0 > i } ?? false
        // Waits 0.32 s for the line before to leave.
        let fadeIn = reduceMotion ? 1 : min(max((t - line.0 - 0.32) / 0.5, 0), 1)
        Group {
          if line.0 == Take.lineYears {
            yearsLine(s, t)
          } else {
            Text(line.1)
              .foregroundColor(cream)
              .multilineTextAlignment(.center)
              .lineSpacing(2)
          }
        }
          .opacity(shown ? fadeIn : 0)
          .offset(y: shown ? (1 - fadeIn) * 10 : gone ? -18 : 0)
          .animation(reduceMotion ? nil : .easeIn(duration: 0.34), value: now)
      }
    }
    .frame(maxWidth: .infinity, minHeight: 120, maxHeight: 120, alignment: .top)
  }

  /// The years, in breaths: "Over your life," … "that's 17" … "years."
  /// then a pen line under "17 years", then "Just on your phone." Ivory only.
  private func yearsLine(_ s: TakeScript, _ t: Double) -> some View {
    let appear = { (at: Double) in reduceMotion ? (t >= at ? 1.0 : 0.0) : min(max((t - at) / 0.45, 0), 1) }
    let draw = progress(t, Take.yearsUnderline)
    let medium = Font.custom("Inter-Medium", size: 28)
    let bold = Font.custom("Inter-SemiBold", size: 28)
    return VStack(spacing: 4) {
      Text("Over your life,").font(medium)
      HStack(alignment: .firstTextBaseline, spacing: 0) {
        Text("that's ").font(medium)
        HStack(alignment: .firstTextBaseline, spacing: 0) {
          Text(s.lifeValue).font(bold)
          Text(" \(s.lifeUnit)").font(bold).opacity(appear(Take.yearsWord))
        }
        .overlay(alignment: .bottomLeading) {
          GeometryReader { g in
            Rectangle()
              .fill(cream)
              .frame(width: g.size.width * draw, height: 2)
              .offset(y: g.size.height + 1)
          }
        }
        Text(".").font(bold).opacity(appear(Take.yearsWord))
      }
      .opacity(appear(Take.yearsCount))
      Text("Just on your phone.").font(medium).opacity(appear(Take.yearsPhone))
    }
    .foregroundColor(cream)
    .multilineTextAlignment(.center)
  }
}
