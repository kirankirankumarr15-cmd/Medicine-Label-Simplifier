# 💊 MedSimplify — Medicine Label Simplifier

**MedSimplify** is a cutting-edge, AI-powered health application designed to bridge the gap between complex medical jargon and patient understanding. By scanning medicine labels, the app provides instant, human-friendly instructions, safety warnings, and dosage guidance in multiple languages.

![App Screenshot](https://raw.githubusercontent.com/kirankirankumarr15-cmd/Medicine-Label-Simplifier/main/public/screenshot.png) *(Note: Add your actual screenshot path here)*

## 🚀 Key Features

- **📸 Instant Label Scanning**: Use your camera to scan any medicine label. Powered by **Tesseract.js** for high-accuracy OCR.
- **🤖 AI-Powered Simplification**: Leverages **Google Gemini / OpenAI** to translate complex pharmaceutical terms into clear, actionable instructions.
- **🎙️ AI Voice Assistant**: A hands-free, interactive voice agent that answers your questions about medications in real-time.
- **⚠️ Drug Interaction Checker**: Scan multiple medicines to check for potential dangerous interactions or safety warnings.
- **🌍 Multilingual Support**: Access instructions in **English, Hindi, and Kannada** to ensure clarity for diverse users.
- **📜 History & Profile**: Keep track of all your scanned medications and manage your health profile securely.
- **🔒 Secure Authentication**: User accounts powered by **NextAuth.js** with encrypted sessions.

## 🛠️ Tech Stack

- **Framework**: [Next.js 16.2 (Turbopack)](https://nextjs.org/)
- **Frontend**: [React 19](https://react.dev/), [Tailwind CSS 4](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Database**: [SQLite](https://www.sqlite.org/) with [Prisma ORM](https://www.prisma.io/)
- **AI/ML**: 
  - [Google Gemini API](https://ai.google.dev/) / OpenAI
  - [Tesseract.js](https://tesseract.projectnaptha.com/) (Optical Character Recognition)
- **Auth**: [NextAuth.js](https://next-auth.js.org/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)

## 🏁 Getting Started

### Prerequisites
- Node.js 18.x or higher
- npm or yarn

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/kirankirankumarr15-cmd/Medicine-Label-Simplifier.git
   cd Medicine-Label-Simplifier
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up Environment Variables**:
   Create a `.env` file in the root directory and add your keys:
   ```env
   DATABASE_URL="file:./dev.db"
   NEXTAUTH_SECRET="your_secret_here"
   NEXTAUTH_URL="http://localhost:3000"
   GEMINI_API_KEY="your_google_gemini_key"
   # OPENAI_API_KEY="your_openai_key" (Optional)
   ```

4. **Initialize Database**:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Run the Development Server**:
   ```bash
   npm run dev
   ```

6. **Open the App**:
   Navigate to [http://localhost:3000](http://localhost:3000) in your browser.

## 📱 Project Structure

- `src/app`: Next.js App Router (Pages & API Routes)
- `src/components`: Reusable UI components (Voice Agent, Providers, etc.)
- `src/lib`: Shared utilities (Prisma client, AI configuration, translations)
- `prisma`: Database schema and migrations
- `public`: Static assets (images, icons)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request or open an issue for any bugs or feature requests.

---
**Disclaimer**: *MedSimplify is an AI-assisted tool intended for informational purposes only. It is NOT a substitute for professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare provider or pharmacist before taking any medication.*
