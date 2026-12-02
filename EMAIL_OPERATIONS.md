# Corebit Studio — Руководство по эксплуатации почтовой инфраструктуры (`EMAIL_OPERATIONS.md`)

Данный документ описывает эксплуатацию, корпоративную переписку, проверку доставки, безопасность и восстановление почтовой инфраструктуры **Corebit Studio**.

---

## 1. Настройка Resend и Vercel
- **Resend домен отправки:** `corebitsystems.io` (`Status: VERIFIED`, `Region: eu-west-1`)
- **Sending:** `ENABLED`
- **Receiving:** `DISABLED` *(не включать; входящая почта работает через Cloudflare Email Routing)*
- **Open / Click Tracking:** `DISABLED` *(в соответствии с политикой приватности и минимизации трекинга)*
- **Существующие API-ключи Resend:** `Vercel Integration`, `Corebit Studio Vercel`, `corebit-prod`, `corebit-gdpr` *(не удалять и не отзывать; **новый API-ключ для Vercel не требуется**)*.
- **Vercel проект:** `corebit-studio` (Project ID: `prj_flWX4cX1EyHgunkb9ebTjuox4hA9`)
- **Подтверждённые переменные на Vercel (Production и Preview):** `RESEND_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
- **Корпоративный отправитель:** `Corebit Studio <corebitstudio@corebitsystems.io>`
- **Reply-To:** `corebitstudio@corebitsystems.io`
- **Официальный URL в подписи:** `https://studio.corebitsystems.io`

---

## 2. Настройка переменных окружения

Шаблон переменных зафиксирован в `.env.local.example`:

```env
RESEND_API_KEY=re_your_api_key_here
EMAIL_FROM="Corebit Studio <corebitstudio@corebitsystems.io>"
EMAIL_REPLY_TO=corebitstudio@corebitsystems.io
CONTACT_EMAIL=corebitstudio@corebitsystems.io
CONTACT_ACK_ENABLED=false
```

- **Production / Preview (Vercel):** `RESEND_API_KEY` уже настроен в Environment Variables проекта `corebit-studio`. Переменные `EMAIL_FROM`, `EMAIL_REPLY_TO`, `CONTACT_EMAIL` и `CONTACT_ACK_ENABLED` в настройках Vercel отсутствуют — используются безопасные значения по умолчанию из `lib/email/config.ts` (`Corebit Studio <corebitstudio@corebitsystems.io>`, `corebitstudio@corebitsystems.io`, `CONTACT_ACK_ENABLED=false`). Передавать секреты в клиентский бандл (`NEXT_PUBLIC_*`) запрещено.
- **Локальная среда (`.env.local`):** файл исключён из Git (`.gitignore`). Для резервного локального CLI можно использовать отдельный Sending Access API Key.
- **Проверка домена:** модуль `lib/email/config.ts` блокирует отправку, если `EMAIL_FROM` не принадлежит `@corebitsystems.io`.

---

## 3. Отправка корпоративного письма
**Основной способ (рекомендуемый):** индивидуальная корпоративная переписка может осуществляться через **авторизованную интеграцию ChatGPT с Resend** независимо от локального CLI и production deployment.

**Резервный способ (CLI):** локальный защищённый скрипт `scripts/send-corporate-email.mjs` (работает только локально, без публичных HTTP-эндпоинтов).

По умолчанию скрипт запускается в безопасном режиме **`--dry-run`** (только предпросмотр). Для реальной отправки необходимо явно указать флаг **`--send`**.

```bash
# Предпросмотр (dry-run)
node scripts/send-corporate-email.mjs \
  --mode reply \
  --to "client@example.com" \
  --name "Client Name" \
  --subject "Project Scope — Corebit Studio" \
  --body-file ./draft.txt

# Реальная отправка
node scripts/send-corporate-email.mjs \
  --mode reply \
  --to "client@example.com" \
  --name "Client Name" \
  --subject "Project Scope — Corebit Studio" \
  --body-file ./draft.txt \
  --send
```

---

## 4. Ответ на входящее письмо
1. Откройте входящее письмо в вашем корпоративном почтовом ящике (полученном через Cloudflare Email Routing для `corebitstudio@corebitsystems.io`).
2. При необходимости сохранить цепочку писем скопируйте значение заголовка `Message-ID` из исходного письма (например, `<abc123@mail.example.com>`).
3. Подготовьте текст ответа в файле `reply.txt` (абзацы разделяются пустой строкой).
4. Выполните предпросмотр, затем отправку с параметром `--in-reply-to`:

```bash
node scripts/send-corporate-email.mjs \
  --mode reply \
  --to "client@example.com" \
  --name "Client Name" \
  --subject "Re: Original Subject" \
  --body-file ./reply.txt \
  --in-reply-to "<abc123@mail.example.com>" \
  --send
```

Клиент получит письмо от `Corebit Studio <corebitstudio@corebitsystems.io>` с `Reply-To: corebitstudio@corebitsystems.io`, а его ответ вернётся через Cloudflare Email Routing в ту же цепочку.

---

## 5. Отправка PDF-коммерческого предложения
Передайте путь к PDF-файлу через `--attach` (максимум 10 МБ с учётом Base64-кодирования, ~7.5 МБ исходного файла):

```bash
node scripts/send-corporate-email.mjs \
  --mode proposal \
  --to "client@example.com" \
  --name "Client Name" \
  --subject "Proposal: Custom Web Platform — Corebit Studio" \
  --body-file ./proposal-cover.txt \
  --attach ./Corebit-Studio-Proposal.pdf \
  --send
```

---

## 6. Проверка доставки
Успешный ответ `emails.send()` означает **только** статус **`ACCEPTED`** (Resend принял запрос в очередь). Фактическую доставку необходимо проверять отдельно:

```bash
node scripts/send-corporate-email.mjs --status <email_id>
```

Интерпретация статусов:
- `ACCEPTED` (`queued`, `scheduled`) — принято API Resend, ещё не отправлено/не доставлено.
- `SENT` (`sent`) — передано почтовым сервером Resend.
- `DELIVERED` (`delivered`) — подтверждена доставка на сервер получателя.
- `DELIVERY_DELAYED` / `BOUNCED` / `COMPLAINED` / `FAILED` / `SUPPRESSED` — задержка или ошибка доставки.

---

## 7. Обработка ошибок
- `missing_api_key` — не задан `RESEND_API_KEY` в среде выполнения.
- `validation_error` — некорректный email, CRLF-инъекция, пустое тело или недопустимое имя вложения (path traversal).
- `invalid_attachment` — размер вложения превышает 10 МБ после Base64-кодирования.
- `rate_limit_exceeded` / `application_error` / `internal_server_error` — транзиентные ошибки; сервис выполняет **не более 1 повторной попытки** (через 300 мс) с тем же `Idempotency-Key`, что исключает дублирование писем и бесконтрольные ретраи.

---

## 8. Безопасная ротация API-ключа
1. В панели Resend (**API Keys**) создайте новый ключ с правами **Sending Access** для домена `corebitsystems.io`.
2. Обновите `RESEND_API_KEY` в Vercel (Production / Preview) и выполните redeploy.
3. Обновите `RESEND_API_KEY` в локальном `.env.local` (если используется для CLI).
4. Проверьте работу отправки тестовым запросом / формой.
5. **Только после подтверждения** работы нового ключа отзовите старый ключ в панели Resend.

---

## 9. Восстановление почтовой инфраструктуры
При сбое исходящей почты:
1. Проверьте статус `corebitsystems.io` в Resend (`Domains`) — должны быть активны `DKIM` (`resend._domainkey.corebitsystems.io`) и `Return-Path` (`send.corebitsystems.io`).
2. Проверьте наличие и валидность `RESEND_API_KEY` в Vercel.
3. Проверьте квоты и биллинг в Resend.

При сбое входящей почты:
1. Проверьте **Cloudflare Email Routing** и MX-записи `corebitsystems.io` (`route1/2/3.mx.cloudflare.net`).
2. Убедитесь, что **Resend Receiving** остаётся `DISABLED`, а MX-записи не перезаписаны.

---

## 10. Ограничения текущего решения
1. **Rate limiting в serverless (Vercel):** лимитер на базе `Map` работает в памяти конкретного экземпляра/изолята и сбрасывается при cold start; он дополняется cookie-cooldown (`sec_last_submit`) и защитой платформы Vercel.
2. **Лимит вложений:** максимум 10 МБ с учётом Base64-кодирования (~7.5 МБ исходного файла).
3. **Хранение входящей переписки:** проект не хранит входящие письма в БД (используется Cloudflare Email Routing + корпоративный почтовый ящик).
4. **DMARC (`_dmarc.corebitsystems.io`):** сейчас установлен `p=none; adkim=s; aspf=s`. Выравнивание проходит за счёт строгого DKIM (`adkim=s`); перед переходом на `p=quarantine`/`p=reject` следует проанализировать DMARC-отчёты.

---

## 11. Журнал подтверждённых тестов доставки
- **2026-12-02 — Контролируемая корпоративная отправка (ChatGPT + Resend):**
  - `From`: `Corebit Studio <corebitstudio@corebitsystems.io>`
  - `To`: `corebitsystems.office@gmail.com`
  - `Reply-To`: `corebitstudio@corebitsystems.io`
  - `Subject`: `Corebit Studio — Corporate Email Verification`
  - `Email ID`: `01a2356d-d02c-77c9-9748-43256fd7204f`
  - `Resend status`: **DELIVERED**
  - *Примечание:* проверка заголовков `SPF`/`DKIM`/`DMARC` во входящем письме и обратного ответа через Cloudflare Email Routing выполняется владельцем в почтовом ящике.
