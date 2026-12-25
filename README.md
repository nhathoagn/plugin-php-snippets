# PHP & Laravel Backend Snippets (Winc + VS Code)

Extension dùng chung một nguồn snippets duy nhất cho cả **Winc** (`plugin.json`) và **VS Code** (`package.json`), tập trung cho **PHP 8.x, Laravel Backend API và PHPUnit**.

Kết hợp với **Intelephense (LSP)** để có đầy đủ **nhắc code thông minh (IntelliSense)** theo codebase (class, method, biến, auto-import `use`, hover signature/PHPDoc, diagnostics, go-to-definition).

---

## Cài nhanh bằng 1 lệnh (Windows & macOS / Linux)

Yêu cầu: đã cài **Node.js** (để chạy script và cài `intelephense`).

- **Windows (PowerShell / CMD):**
  ```powershell
  D:\code\winc-php-snippets\install.cmd
  ```
- **macOS (MacBook) / Linux:**
  ```bash
  bash ./install.sh
  ```

Script tự động thực hiện trọn gói (có backup `.bak` trước khi sửa file config):
1. Cài `intelephense` toàn cục (`npm i -g intelephense`) nếu chưa có.
2. Link plugin vào **Winc** và bật `plugins.active["local.php-snippets"]` + `lsp.select.php = "intelephense"` trong `config.json`.
3. Link extension vào **VS Code**, cài `bmewburn.vscode-intelephense-client` và tắt `php.suggest.basic` để không bị trùng gợi ý.

### Tùy chọn & Gỡ cài đặt
- Xem trước không ghi file: `install.cmd --dry-run` (Windows) hoặc `bash ./install.sh --dry-run` (macOS/Linux)
- Chỉ cài Winc: `--skip-vscode` · Chỉ cài VS Code: `--skip-winc` · Bỏ qua LSP: `--skip-lsp`
- Gỡ link plugin (giữ nguyên source): `uninstall.cmd` (Windows) hoặc `bash ./uninstall.sh` (macOS/Linux)

Sau khi chạy xong, **mở lại Winc** và **Reload Window trong VS Code** là dùng ngay.

---

## Tùy chọn cho Laravel: gợi ý Facades & Eloquent magic methods

Để Intelephense trên **cả Winc lẫn VS Code** gợi ý đầy đủ `Model::where(...)`, Facades và property của Model, chạy 1 lần trong thư mục project Laravel:

```bash
composer require --dev barryvdh/laravel-ide-helper
php artisan ide-helper:generate
php artisan ide-helper:models -N
```

*(Thêm `_ide_helper.php` và `_ide_helper_models.php` vào `.gitignore` nếu repo chưa có.)*

---

## Bảng tra cứu nhanh Snippets (52 prefix)

### PHP 8.x & PHPUnit (`snippets/php.json`)

| Prefix | Mô tả |
|---|---|
| `php` | `<?php` + `declare(strict_types=1);` |
| `ns` | `namespace ...;` |
| `cls` / `fcls` / `rcls` | `class` / `final class` / `final readonly class` |
| `iface` / `trait` / `enum` | `interface` / `trait` / backed `enum` (PHP 8.1+) |
| `ctor` | Constructor property promotion (`private readonly`) |
| `pubf` / `prof` / `prif` / `pubsf` | Method `public` / `protected` / `private` / `public static` |
| `fn` / `func` | Arrow function / Closure |
| `if` / `ife` / `fe` / `fek` / `fori` / `match` | Cấu trúc điều khiển & `match` |
| `try` / `tryf` / `throw` | Try-catch / finally / throw |
| `amap` / `afilter` / `vd` / `dd` | Array helpers & debug |
| `ptest` / `psetup` / `pexp` | PHPUnit test method / `setUp` / `expectException` |

### Laravel Backend API (`snippets/laravel.json`)

| Prefix | Mô tả |
|---|---|
| `lroute` / `lgroup` | Route đơn / Route group (`prefix` + `middleware`) |
| `lctrl` / `lreq` / `lres` / `ljson` | API Controller / FormRequest / JsonResource / JSON response |
| `lsvc` | Backend Service class |
| `lmodel` / `lhasm` / `lbel` / `lscope` | Eloquent Model / `hasMany` / `belongsTo` / local scope |
| `ltx` / `lselect` / `lmig` | `DB::transaction` / `DB::select` / `Schema::create` |
| `lcache` / `llog` / `lval` / `ljob` | `Cache::remember` / `Log` / `$request->validate` / Queued Job |
| `lftest` / `lget` / `lpost` | Feature Test / `getJson` / `postJson` |

---

## Cài thủ công (tham khảo)

- **Winc:** **Settings → Plugins → Add Plugin** chọn thư mục này; copy `examples/winc-config.example.json` thành `.winc/config.json`.
- **VS Code:** đóng gói `.vsix` bằng `npx @vscode/vsce package` rồi `code --install-extension php-laravel-be-snippets-1.0.0.vsix`; copy `examples/vscode-settings.example.json` vào `.vscode/settings.json`.
