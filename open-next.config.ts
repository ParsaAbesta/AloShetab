// ─── پیکربندی OpenNext برای Cloudflare — AloShetab v5.0-IR ───
// مقادیر پیش‌فرض آداپتر: کش افزایشی «دامی»، صف مستقیم و بدون نیاز به KV/R2
// (مناسب شروع روی پلن رایگان؛ برای ISR واقعی بعداً KV اضافه می‌شود).
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  incrementalCache: "dummy",
});
