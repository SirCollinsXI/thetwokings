/* TheTwoKings · PC Workshop and Price Radar UI translations.
   Data, calculations, source URLs, CSV schema and machine-readable history remain unchanged. */
(()=>{'use strict';
const entries=[
 ["3D-Lehrwerkstatt öffnen","Open the 3D workshop","打开 3D 实训工坊"],
 ["Hardware automatisch auslesen", "Detect my hardware", "自动读取硬件"],
 ["Deine Hardware automatisch auslesen", "Detect your PC hardware", "自动读取电脑硬件"],
 ["Der Windows-Scan erstellt eine Datei mit Modellen und Kapazitäten. Der Import ergänzt die freien Hardwarefelder im Erstcheck auf diesem Gerät.", "The Windows scan creates a file with model names and capacities. Import it to fill in the available hardware fields on this device.", "Windows 扫描会生成一份包含型号和容量的文件。在本机导入后，即可补全初步评估中的硬件信息。"],
 ["Das PowerShell-Skript ist unsigniert. Prüfe den Quelltext vor dem Start. Auf einem Firmen-PC gelten die Vorgaben deiner IT.", "The PowerShell script is unsigned. Review the source before running it. On a work PC, follow your IT policy.", "这个 PowerShell 脚本未签名。运行前请检查源码。在公司电脑上请遵守 IT 规定。"],
 ["PowerShell meldet „Die Ausführung von Skripts ist deaktiviert“", "PowerShell says “running scripts is disabled”", "PowerShell 提示“在此系统上禁止运行脚本”"],
 ["Auf deinem privaten Windows-PC kannst du die geprüfte Datei im Downloadordner einzeln freigeben. Öffne dort Windows PowerShell als normaler Benutzer und führe diese zwei Zeilen nacheinander aus.", "On your own Windows PC, you can unblock the specific file after reviewing it. Open Windows PowerShell in your downloads folder as a standard user and run these two lines in order.", "在自己的 Windows 电脑上，检查文件后可以单独解除该文件的阻止。在下载文件夹中以普通用户身份打开 Windows PowerShell，依次执行以下两行。"],
 ["Der erste Befehl entfernt die Internetmarkierung dieser Datei. Der zweite startet den Scan in einem eigenen PowerShell-Prozess. Die Ausführungsrichtlinie dieses Prozesses endet mit dem Scan.", "The first command removes the internet mark from this file. The second runs the scan in a new PowerShell process. Its execution policy ends with the scan.", "第一行移除该文件的互联网标记。第二行在单独的 PowerShell 进程中运行扫描，该进程的执行策略随扫描结束而失效。"],
 ["Wähle die erstellte jarvis-pc-….json unter „Bericht lokal importieren“. Auf einem verwalteten PC oder bei einer weiteren Sperre kannst du unten den DxDiag-Weg nutzen.", "Select the new jarvis-pc-….json under “Import a report locally”. For managed PCs or if the script is still blocked, use the DxDiag option below.", "在“本地导入报告”中选择生成的 jarvis-pc-….json。如果是单位管理的电脑，或脚本仍被阻止，请使用下方的 DxDiag 方法。"],
 ["Microsoft zur Ausführungsrichtlinie", "Microsoft on execution policies", "Microsoft 执行策略文档"],
 ["Microsoft zur Dateifreigabe", "Microsoft on unblocking a file", "Microsoft 解除文件阻止文档"],
 ["Schon in PowerShell? Dieser Befehl legt den XML-Bericht im aktuellen Ordner ab.", "Already in PowerShell? This command writes the XML report to your current folder.", "如果已经打开 PowerShell，可用以下命令将 XML 报告写入当前文件夹。"],
 ["Windows-Scan herunterladen", "Download the Windows scan", "下载 Windows 扫描脚本"],
 ["Quelltext ansehen", "Read the source", "查看源码"],
 ["So erstellst du den Bericht unter Windows", "How to create the report on Windows", "如何在 Windows 上生成报告"],
 ["Öffne den Downloadordner im Explorer. Öffne pc-scan.ps1 zum Prüfen mit dem Editor.", "Open your downloads folder in File Explorer. Review pc-scan.ps1 in Notepad.", "在文件资源管理器中打开下载文件夹，用记事本查看 pc-scan.ps1。"],
 ["Öffne Windows PowerShell im Downloadordner und starte den Scan als normaler Benutzer.", "Open Windows PowerShell in the downloads folder and run the scan as a standard user.", "在下载文件夹中打开 Windows PowerShell，以普通用户身份运行扫描脚本。"],
 ["PowerShell zeigt den Speicherort an. Öffne die neue Datei jarvis-pc-….json bei Bedarf im Editor und wähle sie hier aus.", "PowerShell shows the file location. You can review the new jarvis-pc-….json file in Notepad before selecting it here.", "PowerShell 会显示文件位置。可先用记事本查看新生成的 jarvis-pc-….json，再在这里选择它。"],
 ["Der Scan erfasst CPU, Grafik, RAM, Mainboard und Laufwerke. Netzteil und Gehäuse kannst du selbst ergänzen.", "The scan reads the CPU, graphics, RAM, motherboard and drives. You can add the power supply and case yourself.", "扫描会读取 CPU、显卡、内存、主板和硬盘。电源及机箱型号可手动补充。"],
 ["Alternative mit dem Windows-Diagnoseprogramm", "Use the built-in Windows diagnostic tool", "使用 Windows 自带的诊断工具"],
 ["Öffne „Ausführen“ mit Windows + R und gib diesen Befehl ein. Warte, bis Windows die Datei erstellt hat.", "Press Windows + R to open Run, enter this command and wait for Windows to create the file.", "按 Windows + R 打开“运行”，输入下列命令，等待 Windows 生成文件。"],
 ["Gib im Dateiauswahldialog denselben Speicherort ein.", "Enter the same file location in the file picker.", "在选择文件对话框中输入相同的文件位置。"],
 ["Der DxDiag-Bericht kann Computernamen, Gerätekennungen und Dateipfade enthalten. Behalte ihn auf deinem Gerät. Die Werkstatt übernimmt daraus nur CPU, Grafik und RAM-Kapazität.", "A DxDiag report may contain your computer name, device identifiers and file paths. Keep it on your device. The workshop uses only the CPU, graphics and memory capacity.", "DxDiag 报告可能含有计算机名称、设备标识及文件路径。请保存在本机。工坊只读取 CPU、显卡及内存容量。"],
 ["Bericht lokal importieren", "Import a local report", "导入本地报告"],
 ["Wähle einen JARVIS- oder älteren TheTwoKings-Bericht (JSON, bis 1 MB) oder einen DxDiag-Bericht (XML, bis 4 MB). Die Datei wird nur in diesem Browserfenster gelesen.", "Choose a JARVIS or older TheTwoKings report (JSON, up to 1 MB), or a DxDiag report (XML, up to 4 MB). The file is read only in this browser window.", "选择 JARVIS 或旧版 TheTwoKings 报告（JSON，最大 1 MB），也可选择 DxDiag 报告（XML，最大 4 MB）。文件仅在当前浏览器窗口中读取。"],
 ["Hardwarebericht auswählen", "Select a hardware report", "选择硬件报告"],
 ["Für den lokalen Import muss JavaScript aktiviert sein.", "Turn on JavaScript to use local import.", "本地导入需要启用 JavaScript。"],
 ["Zum Erstcheck", "Go to the PC check", "前往初步评估"],
 ["Importwerte entfernen", "Clear imported values", "清除导入值"],

 ["Lohnt sich ein Upgrade für deinen PC? Gib dein Ziel, deine Hardware und dein Budget an. Der Erstcheck zeigt dir, was du als Nächstes prüfen kannst.","Is it worth upgrading your PC? Enter your goal, hardware and budget to find out what to check next.","你的电脑值得升级吗？输入你的目标、硬件和预算，看看下一步该检查什么。"],
 ["PC-Check starten","Start the PC check","开始电脑评估"],
 ["Eigene Angebote vergleichen","Compare your offers","比较自己的报价"],
 ["Prototyp","Prototype","原型"],
 ["RAM-Takt","Memory speed","内存速率"],
 ["Import nicht möglich: Datei ist zu groß.","Import failed: the file is too large.","导入失败：文件过大。"],
 ["Import nicht möglich: Kein unterstützter Hardwarebericht.","Import failed: unsupported hardware report.","导入失败：不支持此硬件报告。"],
 ["Ungeschlossene Anführungszeichen in CSV.","Unclosed quotation marks in the CSV file.","CSV 文件中有未闭合的引号。"],
 ["CSV maximal 1 MB.","CSV files can be up to 1 MB.","CSV 文件不得超过 1 MB。"],
 ["CSV ist leer.","The CSV file is empty.","CSV 文件为空。"],
 ["Erwartete Spalten: datum;preis;quelle","Expected columns: datum;preis;quelle","所需列名：datum;preis;quelle（日期；价格；来源）"],
 ["Keine Preispunkte in der Datei.","No price records found in the file.","文件中没有价格记录。"],
 ["← Startseite","← Home","← 首页"],["Mein System","My system","我的电脑"],["Speichermarkt","Memory market","内存市场"],["Preisverlauf","Price history","价格走势"],["THE PC WORKSHOP / WEITERENTWICKELT AUS JARVIS","THE PC WORKSHOP / EVOLVED FROM JARVIS","电脑工作室 / 基于 JARVIS 项目继续开发"],["Erst verstehen.","Understand first.","先了解，"],["Dann","Then","再"],["aufrüsten.","upgrade.","升级。"],["Deinen PC kennen. Engpässe prüfen. Preise einordnen.","Know your PC. Identify bottlenecks. Compare prices.","了解电脑、找出瓶颈、对比价格。"],["Entscheidungen aus Daten statt aus einem Countdown.","Make decisions from evidence, not a countdown.","根据数据做决定，而不是盲目追赶促销倒计时。"],["Lokaler Systemimport","Local hardware import","本地导入硬件信息"],["Nachvollziehbare Regeln","Transparent rules","透明的评估规则"],["Quellen & Datenstand","Sources & data dates","资料来源与数据日期"],["01 / DEINE AUSGANGSLAGE","01 / YOUR CURRENT SYSTEM","01 / 你的电脑现状"],["Was steckt in deinem PC?","What's inside your PC?","你的电脑里有哪些硬件？"],["Dein Hardwarebericht bleibt im Browser.","Your hardware report stays in your browser.","硬件报告仅在浏览器中处理。"],["Kein Upload, keine Seriennummern.","No upload, no serial numbers.","不上传数据，不收集序列号。"],["Windows-PC auslesen","Scan your Windows PC","扫描 Windows 电脑"],["Das lesbare PowerShell-Skript herunterladen.","Download the readable PowerShell script.","下载可读的 PowerShell 脚本。"],["Prüfen und auf deinem Windows-PC ausführen.","Review it and run it on your Windows PC.","检查脚本后，在 Windows 电脑上执行。"],["Die erzeugte JSON-Datei hier auswählen.","Select the resulting JSON file here.","在这里选择生成的 JSON 文件。"],["Scan-Skript herunterladen ↓","Download scan script ↓","下载扫描脚本 ↓"],["Erfasst CPU, GPU, RAM-Module, Mainboard und Datenträger. Die Website kann diese Daten nicht direkt aus dem Browser auslesen. Das Skript installiert nichts und sendet keine Daten.","Collects CPU, GPU, RAM, motherboard and storage details. Browsers cannot retrieve these directly. The script installs nothing and sends no data.","收集 CPU、显卡、内存、主板及硬盘信息。浏览器无法直接读取这些数据；脚本不会安装软件或发送数据。"],["Hardwarebericht importieren","Import hardware report","导入硬件报告"],["Noch kein Hardwarebericht importiert.","No hardware report imported yet.","尚未导入硬件报告。"],["DEIN HARDWAREPROFIL","YOUR HARDWARE PROFILE","你的硬件配置"],["Importiere einen Bericht. Alternativ kannst du die Fragen im Upgrade-Check direkt beantworten.","Import a report or answer the upgrade-check questions manually.","导入报告，或直接回答升级检查问题。"],["Profil aus dieser Ansicht entfernen","Clear hardware profile","清除硬件配置"],["02 / UPGRADE-CHECK","02 / UPGRADE CHECK","02 / 升级评估"],["Aufrüsten mit einem Grund.","Upgrade for a reason.","有依据地升级。"],["Orientierung anhand deiner Beobachtungen.","Guidance based on your observations.","依据你的实际使用情况提出建议。"],["Kein pauschaler Flaschenhals-Prozentsatz.","No made-up bottleneck percentages.","不虚构所谓瓶颈百分比。"],["Wofür nutzt du den PC?","What do you use your PC for?","电脑主要用来做什么？"],["Spiele","Gaming","游戏"],["Video, 3D & Kreativarbeit","Video, 3D & creative work","视频、3D 与创意工作"],["Alltag & Office","Daily use & office","日常与办公"],["Was stört dich aktuell?","What's the current problem?","目前遇到什么问题？"],["Alles läuft ausreichend gut","Everything runs well enough","一切运行正常"],["Bildrate oder Renderleistung zu niedrig","Low FPS or rendering performance","帧率或渲染性能不足"],["Arbeitsspeicher wird knapp","Not enough RAM","内存不足"],["Speicherplatz wird knapp","Not enough storage","存储空间不足"],["GPU-Auslastung unter typischer Last (%)","GPU usage under typical load (%)","正常负载下显卡使用率（%）"],["RAM-Auslastung unter typischer Last (%)","RAM usage under typical load (%)","正常负载下内存使用率（%）"],["Optional, während der betroffenen Anwendung messen","Optional: measure while running the affected app","可选：运行相关程序时测量"],["Optional, nicht im Leerlauf messen","Optional: measure under load, not idle","可选：运行负载时测量，不要在空闲时测量"],["Upgrade-Priorität prüfen ↗","Check upgrade priority ↗","检查升级优先级 ↗"],["DEINE NÄCHSTEN SCHRITTE","YOUR NEXT STEPS","下一步建议"],["Erst messen, dann entscheiden.","Measure first, decide second.","先测量，再决定。"],["Wähle dein tatsächliches Problem. Die Priorität entsteht aus deinem Bedarf und optionalen Lastmessungen. Ein älteres Bauteil allein ist kein Kaufgrund.","Choose your real problem. Priorities depend on your needs and optionally measured loads. Age alone is no reason to buy.","选择实际遇到的问题。优先级基于需求及可选的负载测量，旧硬件不一定需要更换。"],["Die Schwellenwerte 95 % GPU und 90 % RAM sind einfache Orientierungshilfen. Sie ersetzen keine Messung von Frametimes, einzelnen CPU-Kernen, VRAM, Temperaturen und Leistungsaufnahme.","The 95% GPU and 90% RAM thresholds are rules of thumb, not substitutes for frame-time, CPU-core, VRAM, temperature or power measurements.","显卡95%、内存90%的阈值仅供参考，不能替代帧时间、单核CPU、显存、温度和功耗测量。"],["PREISRADAR / AUS DEM PROJEKT PC HARDWAREKOMPONENTEN","PRICE RADAR / PC HARDWARE PROJECT","价格雷达 / 电脑硬件项目"],["Die Markthistorie ist schon da.","Historical data is ready.","历史价格数据已准备好。"],["251 hinterlegte Beobachtungen: DDR5, GeForce RTX 50, Radeon RX 9000 und der Fünfjahresvergleich von DDR4-RAM und NVMe-SSDs. Quellen und unterschiedliche Erhebungsmethoden sind je Datenpunkt angegeben. Datenstand 19.10.2026.","251 observations covering DDR5, GeForce RTX 50, Radeon RX 9000 and five-year DDR4/NVMe trends. Sources and methods are documented for each point. Data as of 19 Oct 2026.","收录251条数据，涵盖DDR5、GeForce RTX 50、Radeon RX 9000以及DDR4和NVMe固态硬盘的五年趋势。每个数据点均标注来源与方法。数据截至2026年10月19日。"],["Interaktiven Preisradar öffnen ↗","Open interactive price radar ↗","打开互动价格雷达 ↗"],["03 / SPEICHERMARKT · DATENSTAND 30.09.2026","03 / MEMORY MARKET · 30 SEP 2026","03 / 存储市场 · 数据截至2026年9月30日"],["Der Markt hat eine Richtung.","Market trends matter.","市场趋势值得关注。"],["Dein Kauf hat einen Zweck.","Your purchase needs a purpose.","购买仍应基于实际需求。"],["Weiter steigende Vertragspreise erwartet","Contract prices expected to rise further","合同价格预计继续上涨"],["TrendForce erwartet für Q4 2026 weiter steigende DRAM- und NAND-Vertragspreise. Für Consumer-Produkte begrenzt schwächere Nachfrage den Preisdruck teilweise. Das spricht gegen die Gewissheit eines baldigen allgemeinen Preissturzes — ein einzelnes RAM-Kit oder SSD-Angebot muss trotzdem separat bewertet werden.","TrendForce expected further increases in DRAM and NAND contract prices for Q4 2026. Weaker consumer demand could moderate some retail pressure. This does not establish future store prices; evaluate each RAM or SSD offer individually.","TrendForce预计2026年第四季度DRAM和NAND合同价格继续上涨。消费需求疲软可能缓和部分零售价格压力，但不能据此确定未来零售价格，具体内存或SSD报价仍需单独比较。"],["Unsere Einordnung der Quelle, keine Preisgarantie. Vertragspreise sind keine deutschen Ladenpreise. Die Angaben werden nicht automatisch aktualisiert.","Our interpretation, not a price guarantee. Contract prices are not German retail prices. Data is not updated automatically.","这是我们的资料解读，并非价格保证。合同价不等于德国零售价，数据不会自动更新。"],["Aktuelle Marktquelle: TrendForce, 30.09.2026 ↗","Market source: TrendForce, 30 Sep 2026 ↗","市场资料：TrendForce，2026年9月30日 ↗"],["Historische Marktausblicke im Vergleich","Compare past market forecasts","历史市场预测对比"],["Damals veröffentlichte Prognosen zur Veränderung gegenüber dem Vorquartal. Bandbreiten aus den jeweiligen Quellen, keine gemessene Endkunden-Preishistorie.","Historical forecasts for quarter-over-quarter changes. Ranges are from the sources, not actual retail price records.","当时发布的环比预测区间，并非实际消费者零售价格历史。"],["Quartal","Quarter","季度"],["Veröffentlichung","Publication","发布日期"],["04 / ECHTE ANGEBOTE. EINE KLARE ZEITREIHE.","04 / REAL OFFERS. CLEAR HISTORY.","04 / 真实报价与清晰的价格曲线"],["Wie steht der Preis wirklich?","What's the actual price?","实际价格如何？"],["Ein exaktes Modell pro Zeitreihe.","One exact model per series.","每条时间序列只跟踪一个具体型号。"],["Gesamtpreise inklusive Versand eintragen.","Include shipping in total prices.","输入含运费的总价。"],["Exaktes Modell / SKU","Exact model / SKU","具体型号 / SKU"],["Beobachtungsdatum","Observation date","观察日期"],["Gesamtpreis inklusive Versand (€)","Total price incl. shipping (€)","含运费总价（欧元）"],["Händler / Quellenlink","Retailer / source URL","商家 / 来源链接"],["Preispunkt hinzufügen +","Add price point +","添加价格点 +"],["Der Preisradar oben enthält die bereits recherchierte Markthistorie. Dieser Bereich dient zusätzlich deinen eigenen exakten Modell-Zeitreihen. Füge belegte Beobachtungen hinzu oder importiere eine CSV-Datei mit datum;preis;quelle. Es wird kein erfundener Preisverlauf angezeigt.","The radar above contains researched historical data. Use this section to track exact models of your choice. Add sourced observations or import a CSV with datum;preis;quelle columns. No fabricated history is displayed.","上面的价格雷达包含已研究的历史数据。此处可为自己选定的具体型号记录价格，添加有来源的观察值或导入包含datum;preis;quelle列的CSV文件。不会显示编造的历史价格。"],["Historische CSV importieren","Import historical CSV","导入历史 CSV"],["Gespeicherte Modell-Zeitreihe","Saved model price series","已保存型号价格序列"],["Noch keine Zeitreihe","No series yet","尚无价格序列"],["Noch keine Preispunkte vorhanden.","No price points yet.","尚无价格数据。"],["Diese Zeitreihe exportieren ↓","Export this series ↓","导出本序列 ↓"],["Diese Zeitreihe entfernen","Delete this series","删除本序列"],["KAUFZEITPUNKT / REGELBASIERT","BUYING TIME / RULE BASED","购买时机 / 规则评估"],["Brauchst du das Upgrade jetzt?","Do you need the upgrade now?","现在需要升级吗？"],["Nein, mein PC reicht aktuell","No, my PC is fine for now","不，目前的电脑够用"],["Ja, ein konkreter Engpass besteht","Yes, I have a real bottleneck","是的，存在实际性能瓶颈"],["Dein Zielpreis (€)","Your target price (€)","目标价格（欧元）"],["Eine Zeitreihe macht den Unterschied.","A history makes the difference.","价格历史数据很重要。"],["Wähle eine Zeitreihe und deinen Bedarf aus.","Select a series and describe your needs.","选择价格序列并确定需求。"],["So entsteht die Einschätzung","How this assessment works","评估方法"],["Mindestens 3 verschiedene Beobachtungstage über mindestens 30 Tage, jüngster Preis höchstens 14 Tage alt. „Nahe am Tief“ bedeutet höchstens 5 % über dem beobachteten Minimum. Diese selbst gewählten Regeln sagen nichts über zukünftige Tiefstpreise aus. Marktausblick und Ladenpreise werden getrennt beurteilt.","At least 3 observation days over 30 days, with the latest price at most 14 days old. “Near low” means within 5% of the observed minimum. These rules do not predict future lows. Market forecasts and store prices are assessed separately.","至少在30天跨度内有3个不同观察日，最新价格不超过14天。接近低点指不高于历史观察最低价的5%。这些规则不能预测未来低价。市场预测与实际零售价分开评估。"],["05 / KOSTEN WIE IN JARVIS — MIT DEINEN ANNAHMEN","05 / COST MODEL · YOUR ASSUMPTIONS","05 / 成本模型 · 使用你的假设"],["Der Kaufpreis ist nur ein Teil.","Purchase price is only part of the cost.","购买价格只是成本的一部分。"],["Kaufpreis (€)","Purchase price (€)","购买价格（欧元）"],["Restwert am Ende (€)","Residual value (€)","期末残值（欧元）"],["Nutzungsdauer (Jahre)","Useful life (years)","使用年限（年）"],["Leistungsaufnahme unter Last (W)","Power under load (W)","负载功率（瓦）"],["Laststunden pro Jahr","Load hours per year","每年负载小时数"],["Leerlaufleistung (W)","Idle power (W)","空闲功率（瓦）"],["Leerlaufstunden pro Jahr","Idle hours per year","每年空闲小时数"],["Strompreis (€/kWh)","Electricity price (€/kWh)","电价（欧元/千瓦时）"],["Kosten berechnen ↗","Calculate costs ↗","计算成本 ↗"],["Beispielannahmen, keine Produktmesswerte. Formel: Kaufpreis − Restwert + Jahre × Strompreis × (Last-Watt × Laststunden + Idle-Watt × Idlestunden) / 1000. Restliche PC-Komponenten, Finanzierung und Reparaturen sind nicht enthalten.","Illustrative assumptions, not product measurements. Formula: purchase price − residual value + years × electricity price × (load watts × load hours + idle watts × idle hours) / 1000. Other parts, financing and repairs are excluded.","此处使用示例假设，并非产品实测。公式：购买价－残值＋年数×电价×（负载瓦数×负载小时＋空闲瓦数×空闲小时）/1000。未含其他零件、融资及维修费用。"],["Hardwareprofile werden nur im Arbeitsspeicher dieser Seite gehalten. Eigene Preisreihen werden lokal in diesem Browser gespeichert und können oben entfernt werden. Kein Händlerabruf, kein Tracking-Skript, kein automatischer PC-Zugriff.","Hardware profiles stay in this page's memory. Custom price series are stored locally in your browser and can be deleted. No retailer scraping, tracking, or direct PC access.","硬件配置只保留在页面内存中。自定义价格序列保存在本地浏览器中，可随时删除。不访问商家、不跟踪用户，也不会自动读取电脑。"],["Zum Komponentenplaner ↗","Go to PC builder ↗","前往电脑配置规划器 ↗"],["Hauptnavigation","Main navigation","主导航"],["Preisvergleich","Price comparison","价格对比"],["Unbekannt","Unknown","未知"],["unbekannt","unknown","未知"],["Kein Hardwareprofil geladen.","No hardware profile loaded.","未加载硬件配置。"],["Profil aus dieser Ansicht entfernt.","Profile cleared from this view.","已从当前页面清除配置。"],["Importiert. Das Profil bleibt nur in dieser geöffneten Seite.","Imported. This profile remains in this open page only.","已导入，硬件配置仅保留在当前打开的页面中。"],["Behalten ist auch ein Upgrade-Plan.","Keeping your PC is a valid plan.","继续使用现有电脑也是合理选择。"],["Wenn dein PC deine Aufgaben gut erfüllt, besteht aktuell kein begründeter Kaufbedarf. Nutze Preisreihen, um einen späteren Kauf vorzubereiten.","If your PC performs well enough, there's no justified need to upgrade now. Use price history to plan for later.","如果电脑能满足需求，目前没有充分的升级理由。可以利用历史价格为未来购买做准备。"],["Arbeitsspeicher zuerst prüfen.","Check memory first.","优先检查内存。"],["RAM-Engpass erst bestätigen.","Verify the RAM bottleneck first.","先确认内存瓶颈。"],["Miss den RAM-Verbrauch in deinem echten Projekt und prüfe Auslagerung sowie Hintergrundprogramme. Bei wiederholt knappem RAM kann mehr Kapazität helfen. Prüfe vor dem Kauf DDR-Generation, Mainboard-QVL und die Modulbelegung; verschiedene Kits sind nicht automatisch gemeinsam stabil.","Measure RAM usage in your actual workload and check swapping and background apps. More capacity may help when RAM repeatedly runs short. Verify DDR generation, motherboard QVL and module layout before buying; mixing kits may be unstable.","在实际工作负载下测量内存使用情况，检查交换空间和后台程序。如内存经常不足，增加容量可能有帮助。购买前请检查DDR代数、主板QVL及插槽配置，混用不同套装可能不稳定。"],["Kapazität statt Plattformwechsel.","Add capacity before replacing the platform.","先补容量，不急着更换平台。"],["Prüfe zuerst freien Speicher und belegte Projektordner. Wenn Kapazität fehlt, kann eine weitere SSD sinnvoller als der Ersatz der vorhandenen sein. Kontrolliere freie M.2-Steckplätze, unterstützte Länge, Schnittstelle und mögliche Lane-Teilung im Mainboard-Handbuch.","Check free space and large folders first. If space is lacking, adding an SSD may be more sensible than replacing one. Verify M.2 slots, length, interface and PCIe lane sharing.","先查看可用空间和大型文件夹。若仅缺容量，加装SSD可能比更换现有硬盘更合适。检查M.2插槽、长度、接口及PCIe通道共享。"],["Grafikleistung als ersten Kandidaten testen.","Test the GPU first.","优先测试显卡性能。"],["Eine hohe GPU-Auslastung bei zu niedriger Leistung deutet auf ein GPU-Limit hin. Teste zunächst reduzierte Auflösung bzw. GPU-intensive Einstellungen. Vor einem GPU-Kauf: Netzteilmodell, Anschlüsse, Gehäuseplatz, Zielauflösung und passende Anwendungsbenchmarks prüfen.","High GPU utilization with low performance may indicate a GPU bottleneck. Try lower resolution and graphics-intensive settings. Before buying: check PSU, connectors, case clearance, target resolution and benchmarks.","显卡占用高而性能不足可能意味着显卡瓶颈。先尝试降低分辨率和图形设置。购买前检查电源、接口、机箱空间、目标分辨率及相关基准测试。"],["Engpass noch nicht eindeutig.","Bottleneck not clear yet.","瓶颈尚不明确。"],["Prüfe bei der betroffenen Szene GPU-Auslastung, einzelne CPU-Kerne, VRAM, RAM, Temperaturen und Frametimes. Ein CPU-Limit kann auch bei geringer CPU-Gesamtauslastung entstehen. Aus den Bauteilnamen allein lässt sich keine belastbare Upgrade-Reihenfolge berechnen.","Check GPU use, individual CPU cores, VRAM, RAM, temperatures and frame times in the affected task. A CPU bottleneck is possible even at low total CPU usage. Component names alone cannot determine upgrade priority.","在实际场景中检查GPU利用率、CPU单核、显存、内存、温度和帧时间。即使CPU总占用低，也可能存在CPU瓶颈。仅凭零件名称不能得出升级优先级。"],["Noch kein Kaufpreis-Signal.","No price signal yet.","尚无足够的价格信号。"],["Lege eine belegte Zeitreihe für ein exaktes Modell an. Der Speichermarktausblick allein bestimmt deinen Kaufzeitpunkt nicht.","Create a sourced price series for an exact model. The memory-market outlook alone cannot determine when to buy.","为具体型号创建有来源的价格序列。仅凭存储市场预测无法决定购买时机。"],["Preisstand aktualisieren.","Refresh price data.","更新价格数据。"],["Noch zu wenig Historie.","Not enough history yet.","历史数据仍不足。"],["Für die Preisregel fehlen mindestens 3 Beobachtungstage über 30 Tage.","Price rule needs at least 3 observation days over 30 days.","价格规则需要至少30天内的3个不同观察日。"],["Bei echtem Engpass kann der Nutzen eines sofortigen Kaufs überwiegen; vergleiche aktuelle Angebote.","A real bottleneck may justify buying now; compare current offers.","若存在实际瓶颈，立即购买可能更合适，请比较当前报价。"],["Wenn dein System reicht, sammle weitere vergleichbare Preispunkte.","If your PC suffices, collect more comparable observations.","若当前电脑够用，可继续收集可比的价格数据。"],["Dein Zielpreis ist noch nicht erreicht.","Your target price has not been reached.","尚未达到目标价格。"],["Wäge diesen Aufpreis gegen den konkreten Engpass ab.","Weigh the premium against your actual bottleneck.","衡量溢价与实际瓶颈的关系。"],["Beobachten ist anhand deines selbst gewählten Preisziels nachvollziehbar.","Waiting makes sense based on your own target price.","根据你设定的目标价格，继续观察是合理的。"],["Kauf anhand deiner Regeln vertretbar.","Buying could make sense under your rules.","按你的规则，可以考虑购买。"],["Ein konkreter Engpass besteht und der letzte Preis liegt höchstens 5 % über dem beobachteten Tief. Prüfe Kompatibilität, Händler und aktuelle Verfügbarkeit. Ein künftig günstigerer Preis bleibt möglich.","A real bottleneck exists and the latest price is within 5% of the observed low. Check compatibility, seller and current availability. Future prices may still fall.","存在实际瓶颈，当前价格距已观察低点不超过5%。请确认兼容性、商家和库存。未来价格仍可能更低。"],["Kein Kaufdruck aus deinem Bedarf.","No urgent need to buy.","目前没有急迫购买需求。"],["Dein System reicht aktuell. Auch ein Preis nahe dem beobachteten Tief schafft allein keinen Bedarf. Beobachte dein exaktes Modell weiter.","Your current PC suffices. A price near the observed low is not itself a reason to buy. Keep tracking your chosen model.","目前电脑够用，价格接近低点也不意味着必须购买。可继续跟踪具体型号。"],["Bedarf vorhanden, Preis weiter vergleichen.","Upgrade needed, keep comparing prices.","有升级需求，继续比较价格。"],["Preispunkt lokal übernommen.","Price point saved locally.","价格点已在本地保存。"],["Maximal 100 Modelle.","Maximum 100 models.","最多100个型号。"],["Bitte einen gültigen Modellnamen eingeben.","Enter a valid model name.","请输入有效型号名称。"],["Bitte Datum, positiven Preis und eine Quelle prüfen. Keine zukünftigen Daten.","Check date, positive price and source. Future dates are not allowed.","请检查日期、正数价格和来源，不接受未来日期。"],["Restwert darf in diesem Kostenmodell nicht höher als der Kaufpreis sein.","Residual value cannot exceed purchase price in this model.","在此成本模型中，残值不得超过购买价格。"],["Last- und Leerlaufstunden dürfen zusammen 8.760 Stunden pro Jahr nicht überschreiten.","Load and idle time together cannot exceed 8,760 hours per year.","每年负载与空闲总小时数不能超过8760小时。"],["Browser-Speicher nicht verfügbar. Exportiere deine Zeitreihe vor dem Schließen.","Browser storage unavailable. Export your series before leaving.","浏览器存储不可用，请在关闭前导出价格序列。"],["Gesamtpreis in € · eigene Beobachtungen","Total price in € · your observations","总价（欧元）· 自己的记录"],["Veränderung zum Vorquartal (%) · damalige Prognosen","Forecast change from previous quarter (%)","当时预测的环比变化（%）"],["Monatsminimum","Monthly minimum","月度最低价"],["Datum","Date","日期"],["Quelle","Source","来源"],["← Zur Hardware-Garage","← Back to PC Workshop","← 返回电脑工作室"],["TheTwoKings / PC Hardwarekomponenten","TheTwoKings / PC Components","TheTwoKings / 电脑配件"],["Preise im Verlauf","Price history","价格走势"],["DDR5, GeForce RTX 50 und Radeon RX 9000 · deutsche Händlerpreise bis 17.10.2026","DDR5, GeForce RTX 50 and Radeon RX 9000 · German retail prices through 17 Oct 2026","DDR5、GeForce RTX 50、Radeon RX 9000 · 德国零售价截至2026年10月17日"],["Mouseover zeigt veröffentlichte Messpunkte. Klicken oder tippen fixiert die Werte und Quellenlinks. Mit Tab und den Pfeiltasten lassen sich die Messpunkte auch per Tastatur erkunden.","Hover to explore documented data points. Click or tap to pin values and source links. Use Tab and arrow keys for keyboard access.","鼠标悬停查看已记录的价格点；点击或触摸可固定数值及来源链接。也可使用Tab及方向键操作。"],["DDR5 & aktuelle Grafikkarten","DDR5 & current GPUs","DDR5 与当前显卡"],["RAM & SSD: fünf Jahre","RAM & SSD: five years","内存与SSD：五年"],["Preisdaten als CSV","Download price data CSV","下载价格 CSV"],["Datenbasis und Vergleichsmaßstab","Data basis and comparison","数据基础与比较标准"],["DDR5: 32 GB als 2 × 16 GB, mindestens 6000 MT/s, herstellerunabhängig. Günstigstes lieferbares Angebot regulärer deutscher Händler; Stichproben etwa zur Monatsmitte, keine Monatsdurchschnitte.","DDR5: 32 GB as 2 × 16 GB, at least 6000 MT/s, any manufacturer. Lowest in-stock offer from regular German retailers, sampled around mid-month, not monthly averages.","DDR5以2×16GB、至少6000 MT/s为比较规格，不限品牌。采用德国正规商家有货最低报价，每月中旬抽样，并非月均价格。"],["GPU-Index 100 entspricht der ursprünglichen deutschen Einführungs-UVP des jeweiligen Modells. Diese UVP ist kein gemessener Händlerpreis zum Verkaufsstart. Die alternative Euro-Ansicht zeigt absolute Händlerpreise.","GPU index 100 equals the original German MSRP of each model, not the measured retail price at launch. Switch to euros for absolute retail prices.","显卡指数100对应德国上市建议零售价，并非首发实测商家价格。可切换欧元查看实际报价。"],["Gestrichelte GPU-Linien: unteres Ende lieferbarer Angebote bis Juni 2025. Durchgezogen: günstigstes lieferbares Angebot ab Juli 2025. Die beiden Abschnitte werden wegen des Methodenwechsels nicht verbunden.","Dashed GPU lines show lower-end in-stock offers through June 2025; solid lines show cheapest in-stock offers from July 2025. They are separated because methods changed.","虚线代表截至2025年6月的有货低价区间，实线代表2025年7月起的最低有货报价。因采集方法变化，曲线不直接连接。"],["RTX 5090/5080: erste verfügbare Beobachtung am 23.02.2025, knapp vier Wochen nach Release; die beiden Anfangswerte sind Näherungswerte. Für andere Modelle beginnt die Linie ebenfalls am ersten belegten Preis.","RTX 5090/5080: earliest observations from 23 Feb 2025, nearly four weeks after launch; both are approximations. Other models also start at the first documented price.","RTX 5090/5080首次可用观察数据为2025年2月23日，距发布约四周，初始值为近似值。其他型号也从首个有据可查价格开始。"],["Die Linien verbinden vorhandene Messpunkte nur zur Orientierung. Der Mouseover zeigt ausschließlich veröffentlichte Beobachtungen und keine interpolierten Preise. Bei einzelnen Zeitpunkten fehlen Messungen für andere Modelle.","Lines connect existing points as visual guides. Tooltips show documented observations only, not interpolated prices. Some models lack observations at certain dates.","折线只用于连接已有数据点。悬停提示仅显示已记录数据，不显示插值价格。部分日期可能缺少某些型号的数据。"],["Quellen:","Sources:","来源："],["Frühjahr 2025","Spring 2025","2025年春季"],["zweites Halbjahr 2025","Second half 2025","2025年下半年"],["September 2026","September 2026","2026年9月"],["Oktober 2026","October 2026","2026年10月"],[". Quellenlinks je Messpunkt im Mouseover und im CSV.",". Every point includes source links in the tooltip and CSV.","。每个数据点的来源链接均可在提示框及CSV中查看。"],["Abweichende Datenbasis des Fünfjahresvergleichs","Different data basis for the five-year view","五年图表的数据口径差异"],["Günstige beobachtete US-Angebote je GB in nominalen USD. Keine deutschen Durchschnittspreise und keine unveränderten einzelnen Produkte.","Low observed US offers per GB in nominal USD, not average German prices nor identical products across time.","使用美国市场观察到的每GB低价（名义美元），并非德国平均价，也非同一型号长期跟踪。"],["Oktober 2021 = 100. DDR4-RAM: zunächst McCallum-Einzelbeobachtungen, ab August 2024 Keepa-Monatsminima. Der Quellenwechsel ist als Lücke markiert.","October 2021 = 100. DDR4 series uses McCallum observations initially, then Keepa monthly minima from August 2024. Source transition is marked as a gap.","2021年10月为100。DDR4先使用McCallum个别观察值，2024年8月后使用Keepa月最低价，数据源切换以断点表示。"],["SSD: günstigstes beobachtetes NVMe-Angebot aus wechselnden Modellen und Kapazitäten. Juli 2024 wurde wegen eines als „Renewed“ gekennzeichneten Angebots aus der Kurve ausgeschlossen.","SSD: lowest observed NVMe offers among changing models and capacities. July 2024 excluded because the offer was marked “Renewed”.","SSD使用不同型号和容量下的最低观察报价。2024年7月因商品标为“翻新”而从曲线中排除。"],["Bei Keepa bezeichnet ein Datum wie 01.09.2026 den gesamten September, nicht den Preis am ersten Septembertag. Die Anzeige nennt deshalb den Monat.","In Keepa data, 01 Sep 2026 represents the whole month, not a price on day one. The chart therefore shows the month.","在Keepa数据中，2026年9月1日表示整个月，而非当日价格。因此图表显示月份。"],["Quelle und Methodik:","Source and methodology:","来源与方法："],[". Datenabruf: 19.10.2026.",". Data retrieved: 19 Oct 2026.","。数据检索：2026年10月19日。"],["Datenstand 19.10.2026 · Die Preisreihen aktualisieren sich nicht automatisch. DDR6-PC-RAM ist mangels regulärer Endkundenpreisreihe nicht enthalten.","Data as of 19 Oct 2026. Price series are not updated automatically. DDR6 consumer RAM is excluded because no established retail price history exists.","数据截至2026年10月19日，价格不会自动更新。因暂无常规零售价格历史，未纳入DDR6电脑内存。"],["DDR5 · 32 GB, mindestens 6000 MT/s","DDR5 · 32 GB, at least 6000 MT/s","DDR5 · 32GB，至少6000 MT/s"],["2 × 16 GB · Deutschland · Juli 2025 bis Oktober 2026","2 × 16 GB · Germany · July 2025 to October 2026","2×16GB · 德国 · 2025年7月至2026年10月"],["Preisstichproben ab dem ersten belegten Händlerpreis · Einführungsjahr 2025","Retail snapshots from first documented listing · launched in 2025","从首个可验证商家报价开始抽样 · 2025年上市"],["DDR4-RAM und NVMe-SSDs · fünf Jahre","DDR4 RAM and NVMe SSDs · five years","DDR4内存与NVMe固态硬盘 · 五年"],["Günstige beobachtete US-Angebote je GB · Oktober 2021 bis September 2026","Low observed US offers per GB · October 2021 to September 2026","美国市场每GB低价观察值 · 2021年10月至2026年9月"],["Günstigstes lieferbares Angebot der Kategorie; beliebiger Hersteller.","Lowest in-stock offer in category, any brand.","该类别有货的最低报价，不限品牌。"],["Ungefährer Händlerpreis.","Approximate retailer price.","商家近似价格。"],["Unteres Ende lieferbarer Angebote.","Lower end of available offers.","在售商品低价区间。"],["Günstigstes lieferbares deutsches Händlerangebot.","Cheapest available German retail offer.","德国市场有货最低零售报价。"],["Günstigstes lieferbares deutsches Händlerangebot. Das Datum bezeichnet das Erhebungswochenende, nicht einen tagesgenauen Einzelpreis.","Cheapest in-stock German retail offer. Date denotes a sampling weekend, not an exact daily price.","德国有货最低报价。日期为抽样周末，并非某一天的精确报价。"],["Zum Verkaufsstart waren lieferbare Angebote zur UVP belegt.","At launch, in-stock offers at MSRP were documented.","首发时有可验证的建议零售价现货报价。"],["Einzelbeobachtung","Single observation","单次观察"],["Monatsminimum der Stichprobe","Monthly sample minimum","每月样本最低值"],["Ausgeschlossen: als Renewed angeboten","Excluded: listed as Renewed","已排除：标注为翻新商品"],["Maßstab","Scale","坐标单位"],["Index: Start-UVP = 100","Index: launch MSRP = 100","指数：上市建议零售价=100"],["Euro","Euro","欧元"],["Datenreihen","Data series","数据序列"],["Keine Datenreihe ausgewählt.","No series selected.","未选择任何数据序列。"],["Messwerte schließen","Close data tooltip","关闭数据提示"],["Schließen","Close","关闭"],["Originalquelle öffnen","Open original source","打开原始来源"],["Werte fixiert. Erneut ins Diagramm klicken oder Esc zum Lösen.","Values pinned. Click again or press Esc to unpin.","已固定数值，再次点击或按Esc解除固定。"],["Klicken oder tippen zum Fixieren der Werte und Quellenlinks.","Click or tap to pin values and source links.","点击或触摸以固定数值和来源链接。"],["Beobachtungszeitraum","Observation period","观察期间"],["Index · Einführungs-UVP = 100","Index · launch MSRP = 100","指数 · 首发建议零售价=100"],["Händlerpreis inkl. MwSt. (€)","Retail price incl. VAT (€)","含增值税的零售价（欧元）"],["Preis je GB (USD)","Price per GB (USD)","每GB价格（美元）"],["Index · Oktober 2021 = 100","Index · October 2021 = 100","指数 · 2021年10月=100"],["Ausgeschlossen: Renewed","Excluded: Renewed","排除：翻新"],["Messpunkte und Quellen per Mouseover, Klick oder Pfeiltasten.","Explore data and sources with hover, click or arrow keys.","可通过悬停、点击或方向键查看数据与来源。"],["Interaktives Liniendiagramm; Pfeiltasten wählen veröffentlichte Messpunkte.","Interactive line chart; arrow keys select documented points.","交互式折线图；使用方向键选择已记录的价格点。"]];
entries.push(
 ["Import nicht möglich: Die Datei enthält kein gültiges JSON.","Import failed: the file does not contain valid JSON.","导入失败：文件不是有效的 JSON。"],
 ["JARVIS PC-Werkstatt","JARVIS PC Workshop","JARVIS 电脑工坊"],
 ["Prüfe ein Problem, sieh dir deine Bauteile an oder vergleiche Kosten. Für den ersten Check genügt eine Beobachtung.","Check a problem, inspect your components or compare costs. Start with something you have noticed.","可以排查问题、查看硬件或比较成本。先从你遇到的现象开始。"],
 ["Engpass prüfen","Check a bottleneck","排查性能瓶颈"],
 ["Hardware ansehen","Inspect hardware","查看硬件"],
 ["Angebote vergleichen","Compare prices","比较报价"],
 ["Kosten berechnen","Calculate costs","计算成本"],
 ["Werkzeuge","Tools","工具"],
 ["Was fällt dir an deinem PC auf?","What have you noticed on your PC?","你的电脑出现了什么情况？"],
 ["Wähle eine Beobachtung","Choose an observation","请选择一种情况"],
 ["Er stockt oder braucht zu lange","It stutters or takes too long","运行卡顿或耗时过长"],
 ["Der Speicherplatz für Dateien wird knapp","I am running out of space for files","保存文件的磁盘空间快用完了"],
 ["Viele Programme gleichzeitig bremsen den PC aus","It slows down when many apps are open","同时打开多个程序后电脑变慢"],
 ["Er läuft für meine Aufgaben gut","It handles my tasks well","目前能满足我的需求"],
 ["Was läuft dabei?","What are you running?","当时在运行什么？"],
 ["Noch unbekannt","Not sure yet","暂时不清楚"],
 ["Messwert ergänzen (freiwillig)","Add a measurement (optional)","补充测量值（可选）"],
 ["Die Auslastung siehst du in Windows im Task-Manager unter „Leistung“. Miss während des Problems.","In Windows, check Performance in Task Manager while the problem is happening.","问题出现时，在 Windows 任务管理器的“性能”页查看占用率。"],
 ["Nächsten Schritt anzeigen","Show my next step","查看下一步"],
 ["Dein nächster Schritt","Your next step","你的下一步"],
 ["Beim Spielen","While gaming","玩游戏时"],
 ["Bei Video oder 3D","During video or 3D work","处理视频或 3D 项目时"],
 ["Bei alltäglichen Aufgaben","During everyday tasks","日常使用时"],
 ["Prüfe im selben Spiel dieselbe Szene bei niedrigerer Auflösung. Verbessert sich die Bildrate, lohnt ein genauerer Blick auf die GPU.","Try the same scene in the same game at a lower resolution. If the frame rate improves, look more closely at the GPU.","在同一游戏场景中降低分辨率再试。如果帧率提高，值得进一步检查显卡。"],
 ["Miss dieselbe Vorschau oder denselben Export zweimal. Prüfe dabei, ob die Anwendung die GPU-Beschleunigung unterstützt und nutzt.","Time the same preview or export twice. Check whether the application supports GPU acceleration and has it enabled.","对同一段预览或导出测量两次，检查软件是否支持并启用了 GPU 加速。"],
 ["Wiederhole genau die langsame Aufgabe. Sortiere die Prozesse im Task-Manager nach CPU, Arbeitsspeicher und Datenträger und beobachte, was dabei ansteigt.","Repeat the slow task. In Task Manager sort processes by CPU, memory and disk and see which usage rises.","重复同一个缓慢操作，在任务管理器中依次按 CPU、内存、磁盘占用率排序，观察哪项升高。"],
 ["Wiederhole dieselbe Aufgabe und beobachte, ob dabei GPU, Arbeitsspeicher oder Datenträger dauerhaft stark ausgelastet sind.","Repeat the same task and see whether the GPU, memory or disk stays busy.","重复同一项任务，观察显卡、内存或磁盘是否持续高负载。"],
 ["Eigene Preisbeobachtungen","Your price observations","自己的价格记录"],
 ["Marktdaten und Quellen öffnen","Browse market data and sources","查看市场数据及来源"],
 ["Kauf- und Stromkosten","Purchase and electricity costs","购置与用电成本"],
 ["Für den Check brauchst du keinen Hardwarebericht.","You can run the check without a hardware report.","无需硬件报告即可排查。"],
 ["Nicht angegeben","Not provided","未提供"],
 ["Preisbeobachtungen hinzugefügt.","Price observations added.","已添加价格记录。"],
 ["Diese Preisbeobachtungen sind bereits vorhanden.","These price observations are already saved.","这些价格记录已存在。"],
 ["Preispunkte nur in dieser Ansicht. Exportiere die Zeitreihe vor dem Schließen.","Prices are available for this session only. Export the series before closing the page.","价格记录仅保留在当前页面，关闭前请导出。"],
 ["Dieses Modell enthält bereits zu viele Preispunkte. Exportiere oder entferne zuerst ältere Einträge.","This model would exceed the price record limit. Export or remove older entries first.","此型号的记录数会超过上限。请先导出或删除较早记录。"],
 ["Browser-Speicher konnte nicht aktualisiert werden. Beim Neuladen können alte Daten wieder erscheinen.","Browser storage could not be updated. Old data may reappear after reloading.","无法更新浏览器存储，刷新后旧数据可能会再次出现。"],
 ["Ein Preis pro Beobachtung. Wähle ein exaktes Modell und rechne den Versand mit ein.","Record the total for one exact model, including delivery, each time you check a price.","每次记录同一具体型号的含运费总价。"],
 ["Zum Inhalt","Skip to content","跳转到正文"],
 ["Sprache","Language","语言"],
 ["Prüfe zuerst, welche Dateien und Programme den meisten Platz belegen. Reicht Aufräumen nicht aus, sieh im Mainboard-Handbuch nach, welche weitere SSD passt.","Find the files and apps taking up the most space. If clearing space is not enough, check your motherboard manual for a compatible additional SSD.","先找出占空间最多的文件和程序。如果清理后仍不够，再查主板手册，确认可以加装哪种 SSD。"],
 ["Öffne die Programme, bei denen dein PC langsamer wird. Schließe eine große Anwendung. Wird der PC schneller und sinkt die Speicherauslastung deutlich, prüfe den Arbeitsspeicher genauer.","Open the apps that slow your PC down, then close one large app. If the PC responds faster and memory use drops sharply, investigate memory pressure.","打开让电脑变慢的几个程序，再关闭其中一个占用较大的程序。如果电脑明显变快且内存占用下降，就进一步检查内存是否紧张。"],
 ["Der Arbeitsspeicher ist während des Problems fast voll. Wiederhole die Messung ohne Hintergrundprogramme. Bevor du mehr RAM kaufst, prüfe die freien Steckplätze und den unterstützten Speichertyp.","Memory was nearly full during the slowdown. Repeat the measurement with background apps closed. Before buying more RAM, check the free slots and supported memory type.","卡顿时内存接近用满。关闭后台程序后再测一次。购买内存前，请先确认空闲插槽和支持的内存类型。"],
 ["Eine langsame Anwendung kann verschiedene Ursachen haben. Probiere zuerst den folgenden Vergleich.","An app can run slowly for several reasons. Try this comparison first.","软件运行缓慢可能有多种原因，先试做下面的对比。"],
 ["Die GPU ist während des Problems stark ausgelastet. Teste zuerst, ob eine geringere Grafiklast die Wartezeit verkürzt.","GPU use was high during the slowdown. Start by testing whether reducing the graphics workload improves performance.","出现卡顿时，显卡负载较高。先降低图形负载，看看等待时间是否缩短。"],
 ["Preisradar","Price Radar","价格雷达"],
 ["JARVIS PC-Werkstatt | TheTwoKings","JARVIS PC Workshop | TheTwoKings","JARVIS 电脑工坊 | TheTwoKings"],
 ["Prognosen vom 30. September 2026","Forecasts published on 30 September 2026","2026 年 9 月 30 日发布的预测"],
 ["Datum, Preis und Quelle im CSV-Format","CSV columns for date, price and source","CSV 列名依次为日期、价格、来源"]
);
entries.push(...[
 [
  "Dein PC. Dein Budget. Deine Möglichkeiten.",
  "Your PC. Your budget. Your options.",
  "你的电脑，你的预算，你的选择。"
 ],
 [
  "Persönliche Beratung starten",
  "Start personal advice",
  "开始个性化建议"
 ],
 [
  "Was möchtest du mit deinem PC erreichen?",
  "What do you want to achieve with your PC?",
  "你希望电脑实现什么目标？"
 ],
 [
  "Keine Installation. Keine Administratorrechte. Keine Änderung der Windows-Sicherheitseinstellungen.",
  "No installation. No administrator rights. No changes to Windows security settings.",
  "无需安装，无需管理员权限，无需更改 Windows 安全设置。"
 ],
 [
  "Dein Ziel und deine Hardware",
  "Your goals and hardware",
  "你的目标与硬件"
 ],
 [
  "Beginne mit deinem Ziel. Unbekannte Komponenten kannst du leer lassen.",
  "Start with your goal. Leave unknown components blank.",
  "从目标开始，不知道的硬件可以留空。"
 ],
 [
  "Dein Ziel",
  "Your goal",
  "你的目标"
 ],
 [
  "Meinen PC analysieren",
  "Analyze my PC",
  "分析我的电脑"
 ],
 [
  "Meinen PC aufrüsten",
  "Upgrade my PC",
  "升级我的电脑"
 ],
 [
  "Gaming optimieren",
  "Optimize gaming",
  "优化游戏性能"
 ],
 [
  "Neuen PC planen",
  "Plan a new PC",
  "规划新电脑"
 ],
 [
  "Hauptanwendung",
  "Main use",
  "主要用途"
 ],
 [
  "Noch offen",
  "Not decided yet",
  "尚未确定"
 ],
 [
  "Gaming",
  "Gaming",
  "游戏"
 ],
 [
  "Lokale KI",
  "Local AI",
  "本地 AI"
 ],
 [
  "CAD, Video oder 3D",
  "CAD, video or 3D",
  "CAD、视频或 3D"
 ],
 [
  "Alltag und Büro",
  "Everyday and office tasks",
  "日常与办公"
 ],
 [
  "Gemischte Nutzung",
  "Mixed use",
  "混合用途"
 ],
 [
  "Aktuelle Beobachtung",
  "Current observation",
  "当前观察"
 ],
 [
  "Noch nicht gemessen",
  "Not measured yet",
  "尚未测量"
 ],
 [
  "Mein PC reicht aktuell",
  "My PC meets my current needs",
  "目前电脑够用"
 ],
 [
  "Zu wenig Leistung / FPS",
  "Insufficient performance / FPS",
  "性能或帧率不足"
 ],
 [
  "Arbeitsspeicher wird knapp",
  "Running short of memory",
  "内存不足"
 ],
 [
  "Speicherplatz wird knapp",
  "Running short of storage",
  "存储空间不足"
 ],
 [
  "Budget (€)",
  "Budget (€)",
  "预算（欧元）"
 ],
 [
  "Monitorauflösung",
  "Display resolution",
  "显示器分辨率"
 ],
 [
  "Noch unbekannt",
  "Unknown",
  "暂不清楚"
 ],
 [
  "Andere",
  "Other",
  "其他"
 ],
 [
  "RAM (GiB)",
  "RAM (GiB)",
  "内存（GiB）"
 ],
 [
  "RAM-Takt (MT/s)",
  "Memory speed (MT/s)",
  "内存速率（MT/s）"
 ],
 [
  "Netzteilmodell / Leistung",
  "Power supply model / wattage",
  "电源型号 / 功率"
 ],
 [
  "Gehäusemodell",
  "Case model",
  "机箱型号"
 ],
 [
  "z. B. Intel Core i9-12900KF",
  "e.g. Intel Core i9-12900KF",
  "例如 Intel Core i9-12900KF"
 ],
 [
  "z. B. NVIDIA GeForce RTX 2060",
  "e.g. NVIDIA GeForce RTX 2060",
  "例如 NVIDIA GeForce RTX 2060"
 ],
 [
  "Wo finde ich meine Hardware?",
  "Where do I find my hardware?",
  "在哪里查看硬件？"
 ],
 [
  "Drücke Strg + Umschalt + Esc. Öffne im Task-Manager den Bereich „Leistung“. Dort findest du CPU, GPU, RAM und Datenträger.",
  "Press Ctrl + Shift + Esc. Open Performance in Task Manager for CPU, GPU, RAM and disks.",
  "按 Ctrl + Shift + Esc，在任务管理器中打开“性能”，查看 CPU、GPU、内存和磁盘。"
 ],
 [
  "Drücke Windows + R, gib msinfo32 ein und bestätige. Suche nach „BaseBoard-Hersteller“ und „BaseBoard-Produkt“ für dein Mainboard.",
  "Press Windows + R, enter msinfo32, and confirm. Find BaseBoard Manufacturer and BaseBoard Product.",
  "按 Windows + R，输入 msinfo32 并确认。查找主板制造商和主板产品。"
 ],
 [
  "Netzteil und Gehäuse findest du oft auf der Rechnung oder in der Produktbeschreibung. Lasse diese Angaben sonst offen.",
  "Check your invoice or product description for the PSU and case. Leave them blank if unknown.",
  "可在发票或产品说明中查找电源和机箱，不清楚就留空。"
 ],
 [
  "Du brauchst keine Datei aus dem Internet auszuführen. Bitte gib keine Seriennummern, Namen oder anderen persönlichen Daten ein.",
  "You do not need to run an internet download. Do not enter serial numbers, names or other personal data.",
  "无需运行网上下载的文件。请勿输入序列号、姓名或其他个人信息。"
 ],
 [
  "Messwerte ergänzen (freiwillig)",
  "Add measurements (optional)",
  "补充测量值（可选）"
 ],
 [
  "Miss während derselben typischen Aufgabe oder Spielszene im Task-Manager. Ein einzelner Messwert beweist keinen Engpass.",
  "Measure in Task Manager during the same typical task or game scene. A single reading does not prove a bottleneck.",
  "在相同的典型任务或游戏场景中用任务管理器测量，单个读数无法证明瓶颈。"
 ],
 [
  "GPU-Auslastung (%)",
  "GPU utilization (%)",
  "GPU 利用率（%）"
 ],
 [
  "RAM-Auslastung (%)",
  "RAM utilization (%)",
  "内存利用率（%）"
 ],
 [
  "Technischen Erstcheck starten",
  "Start initial technical check",
  "开始初步技术检查"
 ],
 [
  "Eingaben zurücksetzen",
  "Reset entries",
  "重置输入"
 ],
 [
  "Der lokale Erstcheck benötigt JavaScript.",
  "The local check requires JavaScript.",
  "本地检查需要 JavaScript。"
 ],
 [
  "Deine Eingaben bleiben in dieser geöffneten Seite. Es wird nichts an eine KI gesendet.",
  "Your entries stay in this open page. Nothing is sent to AI.",
  "输入仅保留在当前页面，不会发送给 AI。"
 ],
 [
  "02 / DEIN NÄCHSTER SCHRITT",
  "02 / YOUR NEXT STEP",
  "02 / 下一步"
 ],
 [
  "Erst verstehen. Dann aufrüsten.",
  "Understand first. Upgrade second.",
  "先了解，再升级。"
 ],
 [
  "Nach dem Erstcheck erhältst du konkrete Prüfaufgaben und erfährst, welche Angaben für eine sichere Kaufentscheidung fehlen.",
  "The initial check gives you concrete tests and identifies information missing for a safe purchase decision.",
  "初步检查提供具体测试，并指出安全购买决策所缺的信息。"
 ],
 [
  "Technische Einschätzung",
  "Technical assessment",
  "技术评估"
 ],
 [
  "Vor einer Kaufentscheidung prüfen",
  "Check before buying",
  "购买前检查"
 ],
 [
  "Regelbasierte Orientierung, keine bestätigte Kompatibilität, keine FPS-Prognose und keine konkreten Kaufpreise.",
  "Rule-based guidance, not confirmed compatibility, FPS forecasts or purchase prices.",
  "基于规则的指导，不代表已确认兼容性、帧率预测或具体购买价格。"
 ],
 [
  "Marktpreise ansehen ↗",
  "View market prices ↗",
  "查看市场价格 ↗"
 ],
 [
  "Beratungsdaten ansehen oder kopieren",
  "View or copy advisory data",
  "查看或复制咨询数据"
 ],
 [
  "Nur die hier eingegebenen Angaben. Du entscheidest selbst, ob du sie anderweitig verwendest.",
  "Only the information entered here. You choose whether to use it elsewhere.",
  "仅包含此处输入的信息，是否在其他地方使用由你决定。"
 ],
 [
  "Beratungsdaten",
  "Advisory data",
  "咨询数据"
 ],
 [
  "Beratungsdaten kopieren",
  "Copy advisory data",
  "复制咨询数据"
 ],
 [
  "Kopiert. Es wurde nichts versendet.",
  "Copied. Nothing was sent.",
  "已复制，未发送任何内容。"
 ],
 [
  "Text ausgewählt. Kopiere ihn mit Strg + C.",
  "Text selected. Copy it with Ctrl + C.",
  "已选中文本，请按 Ctrl + C 复制。"
 ],
 [
  "KI-Beratung in Vorbereitung",
  "AI advice in preparation",
  "AI 咨询正在准备中"
 ],
 [
  "Der Erstcheck funktioniert ohne KI. Eine externe Analyse wird erst nach gesonderter Freigabe und ausdrücklicher Zustimmung angeboten.",
  "The initial check works without AI. External analysis will only be offered after a separate release and explicit consent.",
  "初步检查无需 AI。外部分析仅在单独启用并获得明确同意后提供。"
 ],
 [
  "Vorhandenen TheTwoKings-JSON-Bericht importieren (optional)",
  "Import an existing TheTwoKings JSON report (optional)",
  "导入已有的 TheTwoKings JSON 报告（可选）"
 ],
 [
  "Nur für einen bereits vorhandenen Bericht. Kein neuer Download erforderlich. Unveränderte Importwerte können die manuellen Felder ergänzen.",
  "For an existing report only. No new download is needed. Imported values can fill manual fields without overwriting edits.",
  "仅适用于已有报告，无需重新下载。导入值可以补充手动字段，不覆盖编辑。"
 ],
 [
  "Plane zuerst nach Anwendungen, Zielauflösung und Gesamtbudget. Bestehende Teile nur übernehmen, wenn ihre Eignung geprüft ist.",
  "Plan around applications, target resolution and total budget. Reuse parts only after checking suitability.",
  "先根据应用、目标分辨率和总预算规划，仅在确认适用后复用现有零件。"
 ],
 [
  "Behalten ist auch ein Upgrade-Plan. Ohne neues Leistungsziel ist kein Kaufbedarf belegt.",
  "Keeping your PC is also an upgrade plan. Without a new performance target, no purchase need is established.",
  "保留现有电脑也是升级方案，没有新的性能目标就没有明确购买需求。"
 ],
 [
  "Prüfe freien Speicherplatz und vorhandene Datenträger. Ein Kapazitätsproblem allein begründet keinen Plattformwechsel.",
  "Check available space and installed drives. A capacity problem alone does not justify replacing the platform.",
  "检查剩余空间和现有磁盘，容量问题本身不足以证明需要更换平台。"
 ],
 [
  "Arbeitsspeicher gezielt prüfen: Hintergrundprogramme schließen, Auslastung und Reaktionszeit unter gleicher Last erneut messen.",
  "Check memory specifically: close background programs and remeasure utilization and response time under the same load.",
  "针对内存检查：关闭后台程序，在相同负载下重新测量利用率和响应时间。"
 ],
 [
  "Die GPU ist unter der gemeldeten Last stark ausgelastet. Prüfe dieselbe Szene mit niedrigerer Auflösung oder Grafikqualität.",
  "GPU use is high under the reported load. Test the same scene at lower resolution or graphics quality.",
  "报告的负载下 GPU 利用率较高，请在较低分辨率或画质下测试同一场景。"
 ],
 [
  "Vergleiche dieselbe Spielszene oder Aufgabe bei unveränderter und reduzierter Grafiklast. Beobachte CPU, GPU und RAM; die Ursache ist noch offen.",
  "Compare the same scene or task at normal and reduced graphics load. Observe CPU, GPU and RAM; the cause remains unconfirmed.",
  "对比相同场景或任务在正常和较低图形负载下的表现，观察 CPU、GPU 和内存，原因尚未确认。"
 ],
 [
  "Beobachte eine typische Aufgabe und notiere, was zu langsam ist. Ohne reproduzierbares Symptom lässt sich kein Engpass bestätigen.",
  "Observe a typical task and record what is slow. Without a reproducible symptom, no bottleneck can be confirmed.",
  "观察典型任务并记录缓慢之处，没有可复现的症状就无法确认瓶颈。"
 ],
 [
  "GPU und RAM sind stark ausgelastet. Prüfe beide Einflüsse getrennt, bevor du Hardware austauschst.",
  "GPU and RAM utilization are high. Test both influences separately before replacing hardware.",
  "GPU 和内存利用率均较高，更换硬件前请分别检查两者的影响。"
 ],
 [
  "Ohne Kaufbudget stehen Messung, Einstellungen und Weiterverwendung im Vordergrund.",
  "With no purchase budget, focus on measurement, settings and reuse.",
  "没有购买预算时，优先测量、调整设置并继续使用现有硬件。"
 ],
 [
  "Behandle dein Budget als Obergrenze, nicht als Pflichtausgabe. Berücksichtige mögliche Zusatzkosten für Netzteil und Kühlung.",
  "Treat your budget as a ceiling, not a spending target. Allow for possible PSU and cooling costs.",
  "将预算视为上限而非必须花完的金额，考虑电源和散热的额外费用。"
 ],
 [
  "Für lokale KI sind Modellgröße, VRAM-Bedarf, unterstützte Software und Arbeitsspeicher entscheidend. Kläre zuerst dein konkretes Modell.",
  "For local AI, model size, VRAM requirements, supported software and RAM matter. Identify your specific model first.",
  "本地 AI 需要考虑模型大小、显存需求、软件支持和内存，先明确具体模型。"
 ],
 [
  "CPU-Modell ergänzen.",
  "Add CPU model.",
  "补充 CPU 型号。"
 ],
 [
  "GPU-Modell ergänzen.",
  "Add GPU model.",
  "补充 GPU 型号。"
 ],
 [
  "RAM-Kapazität ergänzen.",
  "Add RAM capacity.",
  "补充内存容量。"
 ],
 [
  "Exaktes Mainboard-Modell und BIOS-Version prüfen.",
  "Check exact motherboard model and BIOS version.",
  "检查确切主板型号和 BIOS 版本。"
 ],
 [
  "Exaktes Netzteilmodell, Leistung und Anschlüsse ermitteln.",
  "Identify exact PSU model, wattage and connectors.",
  "确认确切电源型号、功率与接口。"
 ],
 [
  "Gehäuse und verfügbaren Platz für die Grafikkarte ermitteln.",
  "Identify case and GPU clearance.",
  "确认机箱及显卡安装空间。"
 ],
 [
  "Maximales Gesamtbudget festlegen.",
  "Set a maximum total budget.",
  "确定总预算上限。"
 ],
 [
  "Monitorauflösung und gewünschte Bildrate festlegen.",
  "Set display resolution and target frame rate.",
  "确定显示器分辨率和目标帧率。"
 ],
 [
  "Vor einem Kauf Herstellerangaben zu Sockel, BIOS, RAM, Anschlüssen, Abmessungen und Leistungsbedarf sowie aktuelle Preise prüfen.",
  "Before buying, check manufacturer specifications for socket, BIOS, RAM, connectors, dimensions and power requirements, and check current prices.",
  "购买前检查厂商的插槽、BIOS、内存、接口、尺寸及功率规格，并核对当前价格。"
 ],
 [
  "258 hinterlegte Beobachtungen: deutsche DDR5- und GPU-Preise bis 15.11.2026; US-Langzeitreihen für DDR4 und NVMe-SSDs bis September 2026. Quellen und Erhebungsmethoden sind je Datenpunkt angegeben. Keine Live-Preise.",
  "258 observations: German DDR5 and GPU prices through 15 Nov 2026; US DDR4 and NVMe history through September 2026. Sources and methods are recorded per point. Not live prices.",
  "258 条记录：德国 DDR5 和 GPU 价格截至 2026 年 11 月 15 日，美国 DDR4 和 NVMe 历史截至 2026 年 9 月。每条记录均标注来源和方法。非实时价格。"
 ],
 [
  "Datenstand: deutsche Preisstichproben 15.11.2026; US-Langzeitreihen bis September 2026. Keine automatische Aktualisierung. DDR6-PC-RAM ist mangels regulärer Endkundenpreisreihe nicht enthalten.",
  "Data: German price snapshots 15 Nov 2026; US history through September 2026. No automatic updates. DDR6 consumer RAM is excluded because no established retail price history exists.",
  "数据：德国价格采样截至 2026 年 11 月 15 日，美国长期数据截至 2026 年 9 月。不自动更新。DDR6 电脑内存暂无稳定零售价格历史，未纳入。"
 ],
 [
  "November 2026",
  "November 2026",
  "2026年11月"
 ],
 [
  "2 × 16 GB · Deutschland · Juli 2025 bis November 2026",
  "2 × 16 GB · Germany · July 2025 to November 2026",
  "2×16GB · 德国 · 2025年7月至2026年11月"
 ]
]);
entries.push(...[
 [
  "DDR5, GeForce RTX 50 und Radeon RX 9000 · deutsche Preisstichproben bis 15.11.2026 · US-Monatsmediane bis November 2026",
  "DDR5, GeForce RTX 50 and Radeon RX 9000 · German price snapshots through 15 Nov 2026 · US monthly medians through November 2026",
  "DDR5、GeForce RTX 50 和 Radeon RX 9000 · 德国价格采样截至2026年11月15日 · 美国月度中位数截至2026年11月"
 ],
 [
  "DDR4, DDR5 & SSD: Langzeitvergleich",
  "DDR4, DDR5 & SSD: long-term comparison",
  "DDR4、DDR5 和 SSD：长期比较"
 ],
 [
  "DDR4, DDR5 und NVMe-SSDs · Vergleich seit 2023",
  "DDR4, DDR5 and NVMe SSDs · comparison since 2023",
  "DDR4、DDR5 与 NVMe 固态硬盘 · 2023年以来对比"
 ],
 [
  "Feste Produktspezifikationen · US-Monatsmediane · Januar 2023 bis November 2026",
  "Fixed product specifications · US monthly medians · January 2023 to November 2026",
  "固定产品规格 · 美国月度中位数 · 2023年1月至2026年11月"
 ],
 [
  "DDR5 · 32 GB / 6000",
  "DDR5 · 32 GB / 6000",
  "DDR5 · 32GB / 6000"
 ],
 [
  "DDR4 · 32 GB / 3200",
  "DDR4 · 32 GB / 3200",
  "DDR4 · 32GB / 3200"
 ],
 [
  "NVMe-SSD · 1 TB",
  "NVMe SSD · 1 TB",
  "NVMe 固态硬盘 · 1TB"
 ],
 [
  "NVMe-SSD · 2 TB",
  "NVMe SSD · 2 TB",
  "NVMe 固态硬盘 · 2TB"
 ],
 [
  "Monatsmedian für eine feste Produktspezifikation; US-Einzelhandel.",
  "Monthly median for a fixed product specification; US retail.",
  "固定产品规格的月度中位数；美国零售市场。"
 ],
 [
  "Index: Januar 2023 = 100",
  "Index: January 2023 = 100",
  "指数：2023年1月 = 100"
 ],
 [
  "Index · Januar 2023 = 100",
  "Index · January 2023 = 100",
  "指数 · 2023年1月 = 100"
 ],
 [
  "US-Dollar",
  "US dollars",
  "美元"
 ],
 [
  "Preis je Kit oder SSD (USD)",
  "Price per kit or SSD (USD)",
  "每套内存或每块固态硬盘的价格（美元）"
 ],
 [
  "Vier vergleichbare US-Preisreihen mit festen Produktspezifikationen. Darunter bleibt die ältere Fünfjahresreihe für DDR4 und NVMe erhalten.",
  "Four comparable US price series for fixed product specifications. The older five-year DDR4 and NVMe history remains below.",
  "四条固定规格的美国价格对比序列。下方保留较早的 DDR4 与 NVMe 五年历史。"
 ],
 [
  "Methodik des neuen Langzeitvergleichs",
  "Methodology of the new long-term comparison",
  "新长期比较的方法"
 ],
 [
  "MemRadar: Median der Tagespreise je Produkt, danach Median der Produkte mit gleicher Spezifikation. Mindestens fünf Produkte je Monat; keine deutschen oder chinesischen Ladenpreise.",
  "MemRadar: median daily price per product, then median across products with the same specification. At least five products per month; not German or Chinese retail prices.",
  "MemRadar：先计算单个产品每日价格的月度中位数，再计算相同规格产品的中位数。每月至少五款产品；并非德国或中国零售价。"
 ],
 [
  "Index: Januar 2023 = 100 je Reihe. Der USD-Maßstab zeigt die absoluten Monatsmediane. Die Produktstichprobe kann sich verändern. Keine Monatswerte für den laufenden Dezember.",
  "Index: January 2023 = 100 for each series. The USD scale shows absolute monthly medians. The product sample can change. No monthly values for the ongoing December.",
  "指数：各序列以2023年1月为100。美元刻度显示实际月度中位数。样本产品可能变化。当前12月尚无完整月度数据。"
 ],
 [
  "Die Stanford-Langzeitdaten reichen in unserem Archiv bis September 2026. Die wieder abrufbare CSV enthält DDR5-Monatsminima von August 2024 bis November 2026, keine fünfjährige DDR5-Reihe. Vor einer Übernahme sind Daten und Weiterverwendungsrechte zu prüfen. Stanford-Mindestpreise in USD/GB bleiben von den MemRadar-Medianen getrennt.",
  "Our Stanford historical archive ends in September 2026. The accessible CSV contains DDR5 monthly minima from August 2024 to November 2026, not a five-year DDR5 series. Data and reuse permissions must be checked before import. Stanford minimum prices in USD/GB remain separate from MemRadar medians.",
  "我们的 Stanford 历史档案截至2026年9月。已恢复可获取的 CSV 包含2024年8月至2026年11月的 DDR5 月度最低价，并非五年 DDR5 序列。导入前需核实数据及再使用权限。Stanford 的美元/GB 最低价与 MemRadar 中位数保持分开。"
 ],
 [
  "Stand 02.12.2026: deutsche Stichproben bis 15.11.2026, MemRadar-US-Monatsmediane bis November 2026, Stanford-US-Archiv bis September 2026. Keine automatische Aktualisierung.",
  "As of 2 Dec 2026: German samples through 15 Nov 2026, MemRadar US monthly medians through November 2026, Stanford US archive through September 2026. No automatic updates.",
  "截至2026年12月2日：德国采样截至11月15日，MemRadar 美国月度中位数截至11月，Stanford 美国档案截至9月。不自动更新。"
 ],
 [
  "446 hinterlegte Datensätze: deutsche DDR5- und GPU-Stichproben bis 15.11.2026, US-Monatsmediane für DDR4, DDR5 und NVMe bis November 2026 sowie ältere Stanford-Langzeitdaten. Quellen und Methoden sind dokumentiert. Keine Live-Preise.",
  "446 records: German DDR5 and GPU samples through 15 Nov 2026, US monthly medians for DDR4, DDR5 and NVMe through November 2026, and older Stanford historical data. Sources and methods are documented. Not live prices.",
  "446 条数据：德国 DDR5 与 GPU 采样截至2026年11月15日，美国 DDR4、DDR5 与 NVMe 月度中位数截至11月，并保留较早的 Stanford 历史数据。来源与方法均有记录。非实时价格。"
 ],
 [
  "Warum ist Speicher so teuer? Ausblick 2027",
  "Why is memory so expensive? 2027 outlook",
  "为何内存如此昂贵？2027年展望"
 ],
 [
  "Marktausblick · Stand 02.12.2026",
  "Market outlook · as of 2 Dec 2026",
  "市场展望 · 截至2026年12月2日"
 ],
 [
  "KI-Rechenzentren benötigen große Mengen HBM (High Bandwidth Memory) und Server-DRAM. Hersteller priorisieren diese Produkte; neue Fertigungskapazität und höhere Ausbeute brauchen Zeit. Die Umstellung älterer DDR4-Fertigung verknappt zusätzlich ältere Speicher.",
  "AI data centers need large amounts of HBM (high bandwidth memory) and server DRAM. Manufacturers prioritize these products; new production capacity and higher yields take time. The shift away from older DDR4 production also constrains legacy memory.",
  "AI 数据中心需要大量 HBM（高带宽内存）与服务器 DRAM。厂商优先供应这些产品，新产能与良率提升需要时间。DDR4 老制程转型也加剧旧一代内存的供应紧张。"
 ],
 [
  "DRAM / DDR4 / DDR5: Laut TrendForce bleibt das Angebot 2027 knapp. Die Vertragspreissteigerungen dürften aber nachlassen; eine Stabilisierung im zweiten Halbjahr 2027 ist möglich.",
  "DRAM / DDR4 / DDR5: TrendForce expects supply to remain tight in 2027, but contract-price increases may slow and prices may stabilize in the second half of 2027.",
  "DRAM / DDR4 / DDR5：TrendForce 预计2027年供应仍偏紧，但合约价涨幅可能收敛，下半年可能趋于稳定。"
 ],
 [
  "NAND / SSD: TrendForce erwartet 2027 wachsende Produktion und schwächere Bestellungen. Dadurch können NAND-Vertragspreise sinken.",
  "NAND / SSD: TrendForce expects higher output and softer orders in 2027, which could lower NAND contract prices.",
  "NAND / SSD：TrendForce 预计2027年产量增长、订单走弱，NAND 合约价可能下跌。"
 ],
 [
  "HBM: Der Bericht vom 02.12.2026 erwartet weiterhin hohe Nachfrage und knappe HBM4-Versorgung im Jahr 2027.",
  "HBM: The 2 Dec 2026 report expects strong demand and tight HBM4 supply in 2027.",
  "HBM：2026年12月2日报告预计2027年需求仍强劲，HBM4 供应偏紧。"
 ],
 [
  "Prognosen, keine Garantie. Speicher-Vertragspreise und Endkundenpreise sind unterschiedliche Märkte. Für Grafikkarten und einzelne PC-Komponenten sind zusätzliche Faktoren entscheidend.",
  "Forecasts, not guarantees. Memory contract prices and consumer retail prices are different markets. GPUs and individual PC components depend on additional factors.",
  "预测并非保证。内存合约价与消费零售价属于不同市场。显卡和具体电脑组件还受其他因素影响。"
 ],
 [
  "HBM und Fertigungskapazität · 30.07.2026",
  "HBM and manufacturing capacity · 30 Jul 2026",
  "HBM 与制造产能 · 2026年7月30日"
 ],
 [
  "MemRadar Build-Cost Index · 02.12.2026 ↗",
  "MemRadar Build-Cost Index · 2 Dec 2026 ↗",
  "MemRadar 装机成本指数 · 2026年12月2日 ↗"
 ]
]);
entries.push(
 ["TrendForce · 07.12.2026 · Enterprise-SSDs:","TrendForce · 7 Dec 2026 · Enterprise SSDs:","TrendForce · 2026年12月7日 · 企业级 SSD："],
 ["Marktausblick · Stand 21.12.2026","Market outlook · as of 21 Dec 2026","市场展望 · 截至2026年12月21日"],
 ["DDR4 und DDR5: Auslaufende DDR4-Fertigung begrenzt das Angebot älterer Chips; PC-DDR5 konkurriert mit Server-DRAM um Kapazität. Die Q4-Prognose vom 01.12. für konventionelle DRAM-Vertragspreise lag bei +10–15 % gegenüber Q3. TrendForce senkt am 21.12. die Nachfrageprognose für 2027: Exportbeschränkungen, geringere Serverbestellungen, schwache PC- und Smartphone-Nachfrage sowie Kapazitätsausbau könnten den Gesamtmarkt sogar in ein leichtes Überangebot führen. Consumer-DRAM-Preise könnten Ende 2027 sinken; der durchschnittliche DRAM-Verkaufspreis im Gesamtjahr dürfte laut Prognose trotzdem steigen.","DDR4 and DDR5: Legacy DDR4 production is being phased out, while PC DDR5 competes with server DRAM for capacity. The 1 Dec forecast put conventional DRAM contract prices at +10–15% in Q4 versus Q3. On 21 Dec TrendForce lowered its 2027 demand outlook: export restrictions, fewer server orders, weak PC and smartphone demand, and capacity expansion could push the overall market into mild oversupply. Consumer DRAM prices could fall late in 2027, even as the forecast full-year average DRAM selling price rises.","DDR4 与 DDR5：旧世代 DDR4 产能逐步退出，PC DDR5 与服务器 DRAM 竞争产能。12月1日预测第四季度一般型 DRAM 合约价环比上涨10–15%。TrendForce 于12月21日下修2027年需求预测：出口限制、服务器订单减少、PC 与手机需求疲弱以及扩产，可能使整体市场转为小幅供过于求。消费型 DRAM 价格可能在2027年底下跌，但预计全年 DRAM 平均售价仍会上涨。"],
 ["NAND / SSD: KI-Inferenz stützt weiterhin Enterprise-SSDs, doch TrendForce erwartet am 21.12. für 2027 ein NAND-Überangebot und schrittweise sinkende Vertragspreise ab dem ersten Halbjahr. Schwächere Nachfrage, kleinere Speicherausstattungen und steigende Bit-Produktion wirken zusammen. Der NAND-Jahresdurchschnittspreis dürfte laut Prognose etwa konstant bleiben. Verbraucher-NVMe-Preise können verzögert reagieren; ein konkreter Preisrückgang im Handel ist nicht garantiert.","NAND / SSD: AI inference continues to support enterprise SSDs, but on 21 Dec TrendForce forecast NAND oversupply in 2027 and gradually falling contract prices from the first half of the year. Weaker demand, smaller device storage configurations and growing bit output act together. Its forecast puts the full-year NAND average selling price roughly flat. Consumer NVMe retail prices may lag; a specific retail price drop is not guaranteed.","NAND / SSD：AI 推理仍支撑企业级 SSD 需求，但 TrendForce 于12月21日预计2027年 NAND 供过于求，合约价自上半年逐步下跌。需求减弱、终端存储容量缩减与位元产量增长共同作用。预计 NAND 全年平均售价大致持平。消费级 NVMe 零售价可能滞后，不保证具体降价幅度或时间。"],
 ["Enterprise-SSDs: Laut TrendForce vom 07.12.2026 stieg der Umsatz der fünf größten Anbieter im Q3 2026 um 48,2 % gegenüber Q2; die Vertragspreise dieses Segments stiegen um knapp 20 %. Zusätzliche KI-Bestellungen aus Nordamerika stützten die Nachfrage. Für Q4 erwartet TrendForce wegen regional schwächerer Nachfrage und GPU-Engpässen langsameres Umsatzwachstum. Das sind keine Verbraucher-NVMe-Preise.","Enterprise SSDs: In its 7 Dec 2026 report, TrendForce put the five largest suppliers’ Q3 2026 revenue growth at 48.2% versus Q2 and this segment’s contract-price increase at nearly 20%. Additional North American AI orders supported demand. It expects slower Q4 revenue growth as regional demand weakens and GPU supplies remain constrained. These are not consumer NVMe retail prices.","企业级 SSD：TrendForce 于2026年12月7日公布，2026年第三季度前五大品牌合计营收较第二季度增长48.2%，该细分市场合约价环比上涨近20%。北美新增 AI 订单支撑需求。预计第四季度受部分地区需求减弱与 GPU 供应不足影响，营收增幅将放缓。这些并非消费级 NVMe SSD 零售价。"],
 ["HBM: Der Bericht vom 02.12. erwartet knappe HBM4-Versorgung 2027. Die Prognose vom 29.09. lag bei +121 % für den gemischten HBM-Durchschnittspreis 2027 gegenüber 2026, auch wegen des Produktmixes. Der Bericht vom 21.12. erwartet eine Verschiebung der Umsatzanteile zugunsten Samsungs; er nennt in der öffentlichen Zusammenfassung keinen neuen Gesamtpreis. HBM ist kein öffentlich gehandelter PC-Speicher; Analystenschätzungen sind keine Endkundenpreise.","HBM: The 2 Dec report expects tight HBM4 supply in 2027. The 29 Sep forecast projected a 121% rise in blended HBM ASP in 2027 versus 2026, partly due to the product mix. The 21 Dec bulletin expects a shift in revenue share toward Samsung; its public summary gives no revised overall price. HBM is not publicly traded PC memory; analyst estimates are not retail prices.","HBM：12月2日报告预计2027年 HBM4 供应偏紧。9月29日预测2027年 HBM 混合平均售价同比上涨121%，部分原因是产品组合变化。12月21日快讯预计三星营收份额提升，公开摘要未给出新的整体价格预测。HBM 并非公开交易的 PC 内存，分析机构估值并非零售价。"],
 ["KI-Nachfrage und GPUs: TrendForce senkte am 18.12. erneut die Wachstumsprognosen für AI-Server-Auslieferungen 2027 und 2028. Exportregeln, Finanzierung, Netzanschlüsse und Genehmigungen bremsen den Ausbau; die öffentliche Zusammenfassung nennt keine neuen Basiswachstumsraten. Gaming-GPU-Angebote folgen einem anderen Markt. 3DCenter berichtet am 20.12. für die beobachtete deutsche Grafikkartengruppe im Dezember 2026 durchschnittlich +91 % gegenüber Dezember 2025; dies ist keine einzelne Modellnotierung. Die vollständige Dezember-Preistabelle war bei dieser Prüfung nicht abrufbar.","AI demand and GPUs: On 18 Dec TrendForce cut its 2027 and 2028 AI server shipment growth forecasts again. Export rules, financing, grid connections and permits slow expansion; the public summary does not give new baseline growth rates. Gaming GPU listings belong to a separate market. On 20 Dec, 3DCenter reported an average increase of 91% for its tracked German graphics card group in Dec 2026 versus Dec 2025; this is not an individual model quote. The complete December price table could not be retrieved during this review.","AI 需求与 GPU：TrendForce 于12月18日再次下修2027及2028年 AI 服务器出货增长预测。出口规则、融资、电网接入与许可拖慢建设；公开摘要未提供新的基准增长率。游戏显卡报价属于不同市场。3DCenter 于12月20日报告，所跟踪德国显卡组2026年12月平均价格较2025年12月上涨91%，并非单一型号报价。本次核查无法获取完整12月价格表。"],
 ["Marktprüfung 21.12.2026: Die 446 historischen Datensätze bleiben unverändert. Deutsche Stichproben bis 15.11.2026, US-Monatsmediane bis November 2026, Stanford-Archiv bis September 2026. Stanford beschreibt auch DDR5, doch der Rohdaten-CSV-Abruf gelang heute nicht; Weiterverwendungsrechte sind ungeklärt. Der Dezember-Bericht von 3DCenter ist bekannt, aber Einzelwerte und Beobachtungsdatum sind nicht verifiziert. US-Dezember-Monatswerte sind noch nicht abgeschlossen. Keine Prüfung der Erreichbarkeit aus Festlandchina.","Market review 21 Dec 2026: The 446 historical records remain unchanged. German samples through 15 Nov 2026, US monthly medians through November 2026, Stanford archive through September 2026. Stanford describes DDR5 too, but the raw CSV could not be retrieved today; reuse permissions remain unclear. The December 3DCenter report is known, but individual values and observation date are unverified. US December monthly values are not final. Accessibility from mainland China has not been tested.","2026年12月21日市场核查：446条历史记录保持不变。德国采样截至11月15日，美国月度中位数截至11月，Stanford 档案截至9月。Stanford 也介绍 DDR5，但今天无法获取原始 CSV，再使用权限尚未明确。已知3DCenter发布12月报告，但单项价格与观察日期尚未核实。美国12月月度数据尚未完成。未测试中国大陆访问情况。"],
 ["Spotmarkt (TrendForce, veröffentlicht 16.12.): DDR5-Chips −5,28 % laut Berichtstitel; DDR4 1Gx8 3200: 40,70 → 40,14 USD vom 09.–15.12. (−1,36 %); 512 Gb TLC-NAND-Wafer am 14.12.: 9,375 USD (−6,89 % zur Vorwoche). Schwache Nachfrage und Lagerabbau drücken die Preise. Das sind keine Modul- oder SSD-Ladenpreise.","Spot market (TrendForce, published 16 Dec): DDR5 chips −5.28% according to the report headline; DDR4 1Gx8 3200: USD 40.70 to 40.14 from 9–15 Dec (−1.36%); 512 Gb TLC NAND wafers on 14 Dec: USD 9.375 (−6.89% week on week). Weak demand and inventory clearance weigh on prices. These are not retail module or SSD prices.","现货市场（TrendForce，12月16日发布）：报告标题显示 DDR5 颗粒下跌5.28%；DDR4 1Gx8 3200 在12月9日至15日从40.70美元跌至40.14美元（−1.36%）；12月14日512 Gb TLC NAND 晶圆报价9.375美元（周跌6.89%）。需求疲弱与去库存压低价格。这些不是内存模组或 SSD 零售价。"],
 ["US-Einzelhandel (MemRadar, Berechnung 20.12.2026): Rollierender Einmonatsvergleich der gleichen Produkte: DDR5 +1,6 % (n=77), DDR4 −4,6 % (n=33), NVMe +5,4 % (n=80). Das sind Mediane der Produktänderungen, keine abgeschlossenen Dezember-Monatsmesspunkte und keine US-Mindestpreise.","US retail (MemRadar, calculated 20 Dec 2026): rolling one-month matched-product comparison: DDR5 +1.6% (n=77), DDR4 −4.6% (n=33), NVMe +5.4% (n=80). These are medians of product changes, not completed December monthly observations or US minimum prices.","美国零售（MemRadar，2026年12月20日计算）：同款商品滚动一个月对比：DDR5 +1.6%（n=77），DDR4 −4.6%（n=33），NVMe +5.4%（n=80）。这些是商品价格变化的中位数，并非已完成的12月月度观测或美国最低价。"],
 ["TrendForce · 21.12.2026 · Speicherprognose:","TrendForce · 21 Dec 2026 · memory forecast:","TrendForce · 2026年12月21日 · 存储预测："],
 ["TrendForce · 16.12.2026 · Spotmarkt:","TrendForce · 16 Dec 2026 · spot market:","TrendForce · 2026年12月16日 · 现货市场："],
 ["TrendForce · 18.12.2026 · AI-Server:","TrendForce · 18 Dec 2026 · AI servers:","TrendForce · 2026年12月18日 · AI 服务器："],
 ["TrendForce · 21.12.2026 · HBM:","TrendForce · 21 Dec 2026 · HBM:","TrendForce · 2026年12月21日 · HBM："],
 ["MemRadar · 20.12.2026:","MemRadar · 20 Dec 2026:","MemRadar · 2026年12月20日："],
 ["3DCenter · 20.12.2026 · Dezember-Bericht (Deutsch)","3DCenter · 20 Dec 2026 · December report (German)","3DCenter · 2026年12月20日 · 12月报告（德语）"],
 ["TrendForce · 29.09.2026 · HBM-Prognose:","TrendForce · 29 Sep 2026 · HBM forecast:","TrendForce · 2026年9月29日 · HBM 预测："]
);
entries.push(
 ["Lohnt sich dieses Upgrade?", "Is this upgrade worth it?", "这项升级值得吗？"],
 ["Welches Upgrade vergleichst du?", "Which upgrade are you considering?", "你想比较哪项升级？"],
 ["Kaufpreis mit Versand (€)", "Purchase price including delivery (€)", "含运费的购入价（€）"],
 ["Erlös für alte Teile (€)", "Sale proceeds for your old parts (€)", "出售旧配件的收入（€）"],
 ["Stromkosten einrechnen", "Include electricity costs", "计入电费"],
 ["Vergleiche die Leistungsaufnahme des ganzen PCs bei derselben Aufgabe. Die Rechnung umfasst die angegebenen Nutzungsstunden.", "Compare whole-system power draw for the same task. The calculation covers the hours you enter.", "比较整机执行相同任务时的功耗，电费仅按你填写的使用时数计算。"],
 ["Verbrauch und Nutzungszeit", "Power and usage", "功耗与使用时间"],
 ["Aktueller PC (W)", "Current PC (W)", "当前电脑（W）"],
 ["PC mit Upgrade (W)", "Upgraded PC (W)", "升级后电脑（W）"],
 ["Nutzungsstunden pro Jahr", "Hours of use per year", "每年使用时数"],
 ["Vergleichszeitraum (Jahre)", "Comparison period (years)", "比较期限（年）"],
 ["Bildraten vergleichen", "Compare frame rates", "比较帧率"],
 ["Nutze Messwerte aus derselben Spielszene bei gleicher Auflösung und Grafikeinstellung.", "Use measured frame rates from the same scene at the same resolution and graphics settings.", "请使用相同游戏场景、分辨率和画质设置下测得的帧率。"],
 ["Messwerte und Ziel", "Measurements and target", "实测值与目标值"],
 ["Aktueller PC (FPS)", "Current PC (FPS)", "当前电脑（FPS）"],
 ["PC mit Upgrade (FPS)", "Upgraded PC (FPS)", "升级后电脑（FPS）"],
 ["Gewünschte Bildrate (FPS)", "Target frame rate (FPS)", "目标帧率（FPS）"],
 ["Vergleich als CSV herunterladen", "Download comparison as CSV", "下载 CSV 比较结果"],
 ["Mit meinem PC vergleichen", "Compare with my PC", "与我的电脑比较"],
 ["Zusätzlicher Kaufpreis beim Behalten", "New spending to keep your PC", "保留当前电脑的新增购置费"],
 ["Upgrade nach Verkauf der alten Teile", "Upgrade cost after selling old parts", "扣除旧配件收入后的升级费用"],
 ["Stromdifferenz im Vergleichszeitraum", "Difference in electricity costs over this period", "这段时间的电费差额"],
 ["Gesamtdifferenz zum Behalten", "Total difference versus keeping your PC", "相对保留当前电脑的总费用差额"],
 ["Budget aus deinem Erstcheck", "Budget from your PC check", "初步评估中的预算"],
 ["FPS-Ziel mit dem aktuellen PC", "Frame rate target with your current PC", "当前电脑是否达到目标帧率"],
 ["FPS-Ziel mit dem Upgrade", "Frame rate target with the upgrade", "升级后是否达到目标帧率"],
 ["Ziel erreicht", "Target met", "已达标"],
 ["Unter dem Ziel", "Below target", "未达标"]
);
entries.push(
 ['DDR5 und aktuelle Grafikkarten','DDR5 and current graphics cards','DDR5 与当前显卡'],
 ['RAM und SSD Fünfjahresvergleich','RAM and SSD five-year comparison','内存与 SSD 五年比较'],
 ['DDR4-RAM','DDR4 RAM','DDR4 内存'],
 ['NVMe-SSD','NVMe SSD','NVMe 固态硬盘']
);
const dictionary=new Map(entries.map(([de,en,zh])=>[de,{de,en,zh}]));
const original=new WeakMap(),last=new WeakMap(),attrs=new WeakMap();
const languages=new Set(['de','en','zh']);
let language='de',busy=false,scheduled=false;
function detect(){
 const q=new URLSearchParams(location.search).get('lang');if(languages.has(q))return q;
 try{const saved=sessionStorage.getItem('ttk-language');if(languages.has(saved))return saved;}catch(_){}
 const browser=(navigator.language||'de').toLowerCase();
 return browser.startsWith('zh')?'zh':browser.startsWith('en')?'en':'de';
}
const prefixes=[
 [' · Monatsmedian',' · monthly median',' · 月度中位数'],
 [' ggü. Januar 2023',' vs. January 2023',' 相比2023年1月'],
 ['Import nicht möglich: ','Import failed: ','导入失败：'],
 ['Preispunkt vom ','Price point from ','价格点日期：'],
 ['Beobachtungen · Tief ','observations · low ','条观察记录 · 最低 '],
 ['Tage alt. Prüfe Verfügbarkeit','days old. Check availability','天前的价格。请检查库存'],
 ['über deinem beobachteten Tief.','above your observed low.','高于你记录的最低价。'],
 ['über deinem Ziel.','above your target.','高于你的目标价。'],
 [' ggü. UVP',' vs. MSRP',' 相比建议零售价'],
 [' ggü. Oktober 2021',' vs. October 2021',' 相比2021年10月'],
 [' Indexpunkte',' index points',' 指数点'],
 ['Start-UVP ','Launch MSRP ','首发建议零售价 '],
 [' · Monatsminimum',' · monthly low',' · 月最低价'],
 [' · zuletzt ',' · latest ',' · 最新 '],
 [' · Hoch ',' · high ',' · 最高 '],
 [' · Tief ',' · low ',' · 最低 '],
 [' Module',' modules',' 个内存模块'],
 [' MT/s laut Windows',' MT/s reported by Windows',' MT/s（Windows读取）'],
 [' Preispunkte importiert; identische Duplikate werden ausgelassen.',' price points imported; identical duplicates skipped.',' 个价格点已导入；相同的重复记录会被跳过。'],
 ['Werte fixiert. Erneut ins Diagramm klicken oder Esc zum Lösen.','Values pinned. Click again or press Esc to unpin.','已固定数值，再次点击或按Esc解除固定。'],
];
// Price-radar labels combine dictionary entries with observation dates and values.
// Translate those display fragments without changing the source data or numbers.
const radarMonths=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const radarShortMonths=['Jan.','Feb.','März','Apr.','Mai','Juni','Juli','Aug.','Sept.','Okt.','Nov.','Dez.'];
function radarDate(s,lang){
 const locale=lang==='zh'?'zh-CN':'en-GB';
 const monthly=/^(\S+) (\d{4})$/.exec(s),short=/^(\S+) (\d{2})$/.exec(s);
 if(monthly&&radarMonths.includes(monthly[1]))return new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(Date.UTC(+monthly[2],radarMonths.indexOf(monthly[1]),1));
 if(short&&radarShortMonths.includes(short[1])){
  const m=radarShortMonths.indexOf(short[1]);
  return lang==='zh'?`${short[2]}年${m+1}月`:`${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m]} ${short[2]}`;
 }
 const dates=s.split('–');
 if(dates.length<=2&&dates.every(d=>/^\d{2}\.\d{2}\.\d{4}$/.test(d)))return dates.map(d=>{
  const [day,month,year]=d.split('.').map(Number);
  return new Intl.DateTimeFormat(locale,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(Date.UTC(year,month-1,day));
 }).join('–');
 return null;
}
function radarComposite(s,lang){
 const t=value=>dictionary.get(value)?.[lang]??value;
 if(s.startsWith('Maßstab '))return t('Maßstab')+' '+t(s.slice(8));
 for(const [separator,suffix]of [['. ','Interaktives Liniendiagramm; Pfeiltasten wählen veröffentlichte Messpunkte.'],['; ','Messpunkte und Quellen per Mouseover, Klick oder Pfeiltasten.']]){
  if(s.endsWith(separator+suffix))return t(s.slice(0,-separator.length-suffix.length))+separator+t(suffix);
 }
 const last=s.lastIndexOf(' · ');
 if(last>=0){const date=radarDate(s.slice(last+3),lang);if(date)return t(s.slice(0,last))+' · '+date;}
 const first=s.indexOf(' · '),date=radarDate(first<0?s:s.slice(0,first),lang);
 if(!date)return null;
 if(first<0)return date;
 // Status rows have labels containing " · ", followed by ": " and a price.
 const parts=s.slice(first+3).split(' · '),rows=[];let label=[];
 for(const part of parts){
  label.push(part);
  if(part.includes(': ')){const row=label.join(' · '),at=row.indexOf(': ');rows.push(t(row.slice(0,at))+row.slice(at));label=[];}
 }
 return date+' · '+(rows.length&&!label.length?rows.join(' · '):s.slice(first+3));
}
function dynamic(s,lang){
 if(lang==='de')return null;
 const invalidPriceRow=/^Ungültiger Preispunkt in Zeile (\d+)$/.exec(s);
 if(invalidPriceRow)return lang==='en'?`Invalid price record on line ${invalidPriceRow[1]}`:`第 ${invalidPriceRow[1]} 行的价格记录无效。`;
 if(/^\d+ Beobachtungen · Tief /.test(s))return s.replace('Beobachtungen · Tief',lang==='en'?'observations · low':'条观察记录 · 最低').replace(' · Hoch ',lang==='en'?' · high ':' · 最高 ').replace(' · zuletzt ',lang==='en'?' · latest ':' · 最新 ');
 if(/^Der jüngste Preis ist \d+ Tage alt\./.test(s))return s.replace(/^Der jüngste Preis ist /,lang==='en'?'The latest price is ':'最新价格为').replace(' Tage alt. Prüfe Verfügbarkeit und aktuellen Gesamtpreis, bevor du eine Kaufentscheidung triffst.',lang==='en'?' days old. Check availability and total price before buying.':'天前的数据。购买前请确认库存和总价。');
 const targetPrice = /^Der letzte Preis (.+?) liegt (.+?) über deinem Ziel\. (.+)$/.exec(s);
 if(targetPrice){
  const [, price, difference, nextStep] = targetPrice;
  const recommendation = dictionary.get(nextStep)?.[lang] || nextStep;
  return lang === 'en' ? `The latest price of ${price} is ${difference} above your target. ${recommendation}` : `最近的价格为 ${price}，比目标价高 ${difference}。${recommendation}`;
 }
 const historyPrefix = 'Für die Preisregel fehlen mindestens 3 Beobachtungstage über 30 Tage.';
 if(s.startsWith(historyPrefix + ' ')){
  const tail = s.slice(historyPrefix.length).trim();
  return dictionary.get(historyPrefix)[lang] + (lang === 'en' ? ' ' : '') + (dictionary.get(tail)?.[lang] || tail);
 }
 if(s.startsWith('Der jüngste Preis liegt ')&&s.includes(' % über deinem beobachteten Tief.'))return s.replace('Der jüngste Preis liegt ',lang==='en'?'The latest price is ':'最新价格比最低记录高').replace(' % über deinem beobachteten Tief. Prüfe Alternativen und bewerte die Kosten des Wartens gegenüber dem Upgrade-Nutzen.',lang==='en'?'% above your observed low. Compare alternatives and the cost of waiting.':'%。请比较替代品以及等待与升级的成本。');
 if(/ über \d+ Jahre · /.test(s)&&s.includes('davon Strom'))return s.replace(' über ',lang==='en'?' over ':'；共 ').replace(' Jahre · ',lang==='en'?' years · ':' 年 · ').replace(' pro Jahr · davon Strom ',lang==='en'?' per year · electricity ':' 每年 · 电费 ').replace(' pro Jahr.',lang==='en'?' per year.':' 每年。');
 if(s.startsWith('Nicht mitgerechnet: '))return s.replace('Nicht mitgerechnet: ',lang==='en'?'Not counted: ':'未计入：');
 let output=radarComposite(s,lang)??s,change=output!==s;
 for(const [de,en,zh]of prefixes){if(output.includes(de)){output=output.replaceAll(de,lang==='en'?en:zh);change=true;}}
 return change?output:null;
}
function translate(raw){
 if(language==='de'||!raw)return raw;const trimmed=raw.trim();if(!trimmed)return raw;
 let result=dictionary.get(trimmed)?.[language];
 if(result===undefined)result=dynamic(trimmed,language);
 if(result===undefined||result===null)return raw;
 const before=raw.match(/^\s*/)?.[0]||'',after=raw.match(/\s*$/)?.[0]||'';
 return before+result+after;
}
function visit(node){
 if(!node.parentElement||node.parentElement.closest('script,style,.language-picker'))return;
 const current=node.nodeValue;let de=original.get(node);
 if(de===undefined||(last.has(node)&&last.get(node)!==current)){de=current;original.set(node,de);}
 const next=translate(de);
 if(next!==current)node.nodeValue=next;
 last.set(node,next);
}
function apply(){
 if(busy)return;busy=true;
 try{
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while((n=walker.nextNode()))visit(n);
  for(const el of document.querySelectorAll('[aria-label],[placeholder],[title],[alt]')){
   let saved=attrs.get(el);if(!saved){saved={};attrs.set(el,saved);}
   for(const key of ['aria-label','placeholder','title','alt']){
    if(!el.hasAttribute(key))continue;
    const value=el.getAttribute(key);
    if(!(key in saved))saved[key]=value;
    const next=translate(saved[key]);
    if(value!==next)el.setAttribute(key,next);
   }
  }
  document.documentElement.lang=language==='zh'?'zh-CN':language;
  const titles={
   workshop:{de:'JARVIS PC-Werkstatt | TheTwoKings',en:'JARVIS PC Workshop | TheTwoKings',zh:'JARVIS 电脑工坊 | TheTwoKings'},
   radar:{de:'Preisradar | TheTwoKings Hardware-Garage',en:'Price Radar | TheTwoKings Hardware Workshop',zh:'价格雷达 | TheTwoKings 电脑工作室'}
  };
  const page=document.body.dataset.pageI18n;
  if(titles[page])document.title=titles[page][language];
  const meta=document.querySelector('meta[name="description"]');
  if(meta)meta.content=page==='radar'?
   {de:'Interaktive PC-Preishistorie mit transparenten Quellen.',en:'Interactive PC hardware price history with sourced observations.',zh:'电脑硬件历史价格交互式图表，包含数据来源。'}[language]:
   {de:'JARVIS PC-Werkstatt für Upgrades und Preisvergleiche.',en:'Plan PC upgrades and compare prices in JARVIS PC Workshop.',zh:'在 JARVIS 电脑工坊规划升级、比较价格。'}[language];
  document.querySelectorAll('[data-set-language]').forEach(b=>{const on=b.dataset.setLanguage===language;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));});
  for(const a of document.querySelectorAll('a[href^="index.html"],a[href^="klassische-startseite.html"],a[href^="werkstatt.html"],a[href^="preisradar.html"],a[href^="jarvis-labor.html"]')){
   const raw=a.getAttribute('href').replace(/\?lang=(de|en|zh)(?=#|$)/,'');
   const target=new URL(raw,location.href);
   target.searchParams.set('lang',language);
   a.setAttribute('href',target.pathname.split('/').pop()+target.search+target.hash);
  }
 }finally{busy=false;}
}
function setLanguage(lang,manual=false){
 if(!languages.has(lang))return;
 language=lang;
 if(manual){
  try{sessionStorage.setItem('ttk-language',lang);}catch(_){}
  const u=new URL(location.href);u.searchParams.set('lang',lang);
  history.replaceState(null,'',u.pathname+u.search+u.hash);
 }
 apply();
}
document.querySelectorAll('[data-set-language]').forEach(b=>b.addEventListener('click',()=>setLanguage(b.dataset.setLanguage,true)));
let waiting=false;
const observer=new MutationObserver(mutations=>{
 if(busy||waiting)return;
 if(mutations.some(m=>m.type==='childList'||m.type==='characterData')){
  waiting=true;queueMicrotask(()=>{waiting=false;apply();});
 }
});
setLanguage(detect());
observer.observe(document.body,{childList:true,characterData:true,subtree:true});
})();
