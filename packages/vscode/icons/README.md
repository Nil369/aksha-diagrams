# Aksha Diagrams (`.ad`) File Icons & OS File Associations

The `aksha-ad.svg` icon and `aksha-icon-theme.json` provide `.ad` file icons inside Visual Studio Code (both via language icon metadata and the **Aksha Diagrams Icons** File Icon Theme).

> **Note:** A VS Code File Icon Theme applies only inside VS Code's Explorer and editor tabs. It does **not** automatically alter operating-system file icons in Windows Explorer, Linux file managers, or macOS Finder.

Below are reference instructions for registering `.ad` (`text/x-aksha-diagram`) at the operating-system level if you ship or configure a standalone desktop viewer or launcher.

---

## Windows (ProgID & Registry)

Register a **ProgID** (`AkshaDiagram.Document`) under `HKEY_CURRENT_USER\Software\Classes` (per-user, no administrator privileges required):

1. **Extension Mapping** (`HKCU\Software\Classes\.ad`):
   - `(Default)` (`REG_SZ`) = `AkshaDiagram.Document`
   - `Content Type` (`REG_SZ`) = `text/x-aksha-diagram`
   - `PerceivedType` (`REG_SZ`) = `text`
2. **ProgID Definition** (`HKCU\Software\Classes\AkshaDiagram.Document`):
   - `(Default)` (`REG_SZ`) = `Aksha Diagram Script`
3. **File Icon** (`HKCU\Software\Classes\AkshaDiagram.Document\DefaultIcon`):
   - `(Default)` (`REG_SZ`) = `C:\Path\To\aksha-ad.ico,0` *(convert `aksha-ad.svg` to a multi-size `.ico`)*
4. **Default Application Open Command** (`HKCU\Software\Classes\AkshaDiagram.Document\shell\open\command`):
   - `(Default)` (`REG_SZ`) = `"C:\Path\To\Code.exe" "%1"` *(or your preferred editor/viewer)*

Notify Windows Explorer of the association change using `SHChangeNotify` or signing out/restarting Explorer.

---

## Linux (Freedesktop Shared MIME Info & `.desktop`)

1. **MIME Type Definition** (`~/.local/share/mime/packages/aksha-diagram.xml`):
   ```xml
   <?xml version="1.0" encoding="UTF-8"?>
   <mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
     <mime-type type="text/x-aksha-diagram">
       <comment>Aksha Diagram DSL Script</comment>
       <sub-class-of type="text/plain"/>
       <glob pattern="*.ad"/>
       <icon name="text-x-aksha-diagram"/>
     </mime-type>
   </mime-info>
   ```
   Update the MIME database:
   ```bash
   update-mime-database ~/.local/share/mime
   ```
2. **Icon Theme Registration**:
   Copy `aksha-ad.svg` to `~/.local/share/icons/hicolor/scalable/mimetypes/text-x-aksha-diagram.svg` and refresh icon caches:
   ```bash
   gtk-update-icon-cache ~/.local/share/icons/hicolor
   ```
3. **Desktop Launcher & Default Application** (`~/.local/share/applications/aksha-diagrams.desktop`):
   ```ini
   [Desktop Entry]
   Name=Aksha Diagrams Editor
   Comment=Edit Aksha Diagram (.ad) files
   Exec=code %F
   Icon=text-x-aksha-diagram
   Terminal=false
   Type=Application
   MimeType=text/x-aksha-diagram;
   ```
   Set default association:
   ```bash
   xdg-mime default aksha-diagrams.desktop text/x-aksha-diagram
   ```

---

## macOS (Application Bundle, Exported UTI & Launch Services)

Inside your `.app` bundle's `Contents/Info.plist`:

1. **Exported UTI (`UTExportedTypeDeclarations`)**:
   ```xml
   <key>UTExportedTypeDeclarations</key>
   <array>
     <dict>
       <key>UTTypeIdentifier</key>
       <string>in.akashhalder.aksha-diagram.ad</string>
       <key>UTTypeDescription</key>
       <string>Aksha Diagram DSL Script</string>
       <key>UTTypeConformsTo</key>
       <array>
         <string>public.plain-text</string>
       </array>
       <key>UTTypeTagSpecification</key>
       <dict>
         <key>public.filename-extension</key>
         <array>
           <string>ad</string>
         </array>
         <key>public.mime-type</key>
         <string>text/x-aksha-diagram</string>
       </dict>
       <key>UTTypeIconFile</key>
       <string>aksha-ad.icns</string>
     </dict>
   </array>
   ```
2. **Document Type (`CFBundleDocumentTypes`)** & **Launch Services**:
   Declare `CFBundleTypeExtensions` (`ad`), `LSItemContentTypes` (`in.akashhalder.aksha-diagram.ad`), `CFBundleTypeIconFile` (`aksha-ad.icns`), and `LSHandlerRank` (`Owner` or `Alternate`). Rebuild Launch Services via `lsregister` when installing the bundle.
