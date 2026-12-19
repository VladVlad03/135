import SwiftUI
import WidgetKit

struct Step: Codable, Identifiable {
 let id: String
 let title: String
 let done: Bool
}
struct Snapshot: Codable {
 let date: String
 let tasks: [Step]
 let progress: Int
 let week: Int
 let goal: String
 let heat: [Int]
 static let empty = Snapshot(date: "", tasks: [], progress: 0, week: 0, goal: "Открыть план", heat: Array(repeating: -1, count: 84))
}
struct Entry: TimelineEntry {
 let date: Date
 let plan: Snapshot
}
struct Provider: TimelineProvider {
 func placeholder(in context: Context) -> Entry { Entry(date: Date(), plan: .empty) }
 func current() -> Entry {
   let fmt = DateFormatter()
   fmt.locale = Locale(identifier: "en_US_POSIX")
   fmt.dateFormat = "yyyy-MM-dd"
   if let raw = UserDefaults(suiteName: "group.app.planner135.mobile")?.string(forKey:"plan"),
      let p = try? JSONDecoder().decode(Snapshot.self, from: Data(raw.utf8)), p.date == fmt.string(from: Date()) {
     return Entry(date: Date(), plan: p)
   }
   return Entry(date: Date(), plan: .empty)
 }
 func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) { completion(current()) }
 func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
   completion(Timeline(entries: [current()], policy: .after(Calendar.current.startOfDay(for: Date()).addingTimeInterval(86400))))
 }
}
let bg = Color(red:0.086,green:0.106,blue:0.133)
let accent = Color(red:0.224,green:0.827,blue:0.325)
struct PlanView: View {
 @Environment(\.widgetFamily) var family
 let p: Snapshot
 let heatOnly: Bool
 var heat: some View {
   HStack(spacing: 4) {
     ForEach(0..<12,id: \.self) { x in
       VStack(spacing: 3) {
         ForEach(0..<7,id: \.self) { y in
           let v = p.heat[x*7+y]
           RoundedRectangle(cornerRadius: 3).fill(v < 0 ? Color.white.opacity(0.08) : v == 0 ? Color.gray.opacity(0.35) : accent.opacity(0.25 + 0.0075 * Double(v))).aspectRatio(1,contentMode:.fit)
         }
       }
     }
   }
 }
 var content: some View {
   VStack(alignment: .leading, spacing: 5) {
     if heatOnly {
       Text("135  ·  Активность").bold()
       heat
     } else if family == .systemSmall {
       ZStack {
         Circle().stroke(Color.gray.opacity(0.2),lineWidth:9)
         Circle().trim(from:0,to:CGFloat(p.progress)/100).stroke(accent,style:StrokeStyle(lineWidth:9,lineCap:.round)).rotationEffect(.degrees(-90))
         Text(p.tasks.isEmpty ? "135" : "\(p.progress)%").font(.title2.bold())
       }.padding(6)
       Text("\(p.tasks.filter{$0.done}.count) из \(p.tasks.count)").frame(maxWidth:.infinity)
     } else {
       if family == .systemLarge {
         Text(p.goal).font(.headline).lineLimit(1)
         Text("Неделя  ·  \(p.week)%").foregroundColor(accent)
         ProgressView(value:Double(p.week),total:100).tint(accent)
       }
       Text("135  ·  Сегодня  \(p.progress)%").bold()
       ProgressView(value:Double(p.progress),total:100).tint(accent)
       ForEach(p.tasks.prefix(5)) { task in
         Link(destination: URL(string:"planner135:///complete?id="+task.id)!) {
           Text((task.done ? "✓  " : "○  ")+task.title).lineLimit(1)
         }
       }
       if family == .systemLarge { heat }
     }
   }.font(.caption).foregroundColor(.white).frame(maxWidth:.infinity,maxHeight:.infinity)
 }
 @ViewBuilder var body: some View {
   if #available(iOSApplicationExtension 17.0, *) { content.containerBackground(for:.widget) { bg } }
   else { content.padding(12).background(bg) }
 }
}
struct Planner: Widget {
 var body: some WidgetConfiguration {
   StaticConfiguration(kind:"Planner",provider:Provider()) { entry in PlanView(p:entry.plan,heatOnly:false) }
   .configurationDisplayName("135 • Мой план").description("Цель и шаги на сегодня").supportedFamilies([.systemSmall,.systemMedium,.systemLarge])
 }
}
struct ActivityMap: Widget {
 var body: some WidgetConfiguration {
   StaticConfiguration(kind:"Map135",provider:Provider()) { entry in PlanView(p:entry.plan,heatOnly:true) }
   .configurationDisplayName("135 • Активность").description("Последние 12 недель").supportedFamilies([.systemMedium])
 }
}
@main struct Widgets135: WidgetBundle {
 var body: some Widget { Planner(); ActivityMap() }
}
