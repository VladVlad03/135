const {
  withAndroidManifest,
  withMainApplication,
  withDangerousMod,
} = require("expo/config-plugins");
const fs = require("fs"),
  path = require("path");
const variants = ["Small", "Medium", "Large", "Heat"];
module.exports = (config) => {
  withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0];
    app.receiver = app.receiver || [];
    variants.forEach((v, j) => {
      const name = "." + v + "Widget";
      if (!app.receiver.some((x) => x.$["android:name"] === name))
        app.receiver.push({
          $: {
            "android:name": name,
            "android:label": [
              "135 • День",
              "135 • Шаги",
              "135 • Неделя",
              "135 • Активность",
            ][j],
            "android:exported": "false",
          },
          "intent-filter": [
            {
              action: [
                {
                  $: {
                    "android:name": "android.appwidget.action.APPWIDGET_UPDATE",
                  },
                },
              ],
            },
          ],
          "meta-data": [
            {
              $: {
                "android:name": "android.appwidget.provider",
                "android:resource": "@xml/planner_" + v.toLowerCase(),
              },
            },
          ],
        });
    });
    return c;
  });
  withMainApplication(config, (c) => {
    if (!c.modResults.contents.includes("PlannerPackage()"))
      c.modResults.contents = c.modResults.contents.replace(
        "PackageList(this).packages.apply {",
        "PackageList(this).packages.apply {\n              add(PlannerPackage())",
      );
    return c;
  });
  return withDangerousMod(config, [
    "android",
    async (c) => {
      const root = path.join(c.modRequest.platformProjectRoot, "app/src/main");
      const write = (p, s) => {
        const file = path.join(root, p);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, s);
      };
      write(
        "java/app/planner135/mobile/Widgets.kt",
        fs.readFileSync(path.join(__dirname, "Widgets.kt"), "utf8"),
      );
      write(
        "res/layout/plan.xml",
        '<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:id="@+id/plan" android:layout_width="match_parent" android:layout_height="match_parent" android:padding="12dp" android:background="#161B22" android:orientation="vertical"><ImageView android:id="@+id/graph" android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:contentDescription="Прогресс"/>' +
          Array.from(
            { length: 6 },
            (_, j) =>
              '<TextView android:id="@+id/line' +
              j +
              '" android:layout_height="wrap_content" android:layout_width="match_parent" android:textColor="#F0F6FC" android:textSize="14sp" android:padding="2dp" android:maxLines="1" android:ellipsize="end"/>',
          ).join("") +
          "</LinearLayout>",
      );
      variants.forEach((v, j) =>
        write(
          "res/xml/planner_" + v.toLowerCase() + ".xml",
          '<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android" android:minWidth="' +
            (j ? 250 : 110) +
            'dp" android:minHeight="' +
            (j === 2 ? 260 : j === 1 ? 150 : 110) +
            'dp" android:resizeMode="horizontal|vertical" android:initialLayout="@layout/plan" android:updatePeriodMillis="1800000" android:widgetCategory="home_screen"/>',
        ),
      );
      return c;
    },
  ]);
};
