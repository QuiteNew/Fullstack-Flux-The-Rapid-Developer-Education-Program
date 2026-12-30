# Lecture 12

The last lecture is about what comes after the course material. It covers four topics, each with slides, companion notes and a working demo. They matter most for your project: it has to be **online**, it has to **talk to a real backend**, and it should not be **easy to break into**. The notes go deeper than the slides; read them when you get to that part of your project.

## The topics

### Deploying an Angular app

Your project must be hosted, and so must any backend it uses: a `localhost` URL in the deployed app does not count. This topic covers:

- what `ng build` produces, and how to use a different API address in development and in production;
- how to put the app on a static host (Netlify, Vercel, Firebase, Cloudflare Pages or GitHub Pages);
- why `/posts/3` gives a 404 after a reload, and the one-line rule that fixes it;
- **CORS**, the reason your app at `localhost:4200` can't read the answers from your Spring Boot API at `localhost:8080`, and how to fix it on the Spring Boot side;
- **MSW**, a backend that runs inside the browser, for when you have no server to host;
- a checklist to go through **before you submit**.

Slides: [Deployment.pptx](Materials/Deployment.pptx). Notes: [Deployment.md](Materials/Deployment.md). Demo: [deploy-demo](Materials/Demos/deploy-demo/README.md).

### Security and authentication in the frontend

The browser is not yours: anyone can read and change what runs in it. This topic covers:

- what that means for your code;
- how cross-site scripting (XSS) works, and how Angular protects you from it (unless you switch the protection off);
- how logging in works with tokens, where to keep the token, and how an interceptor sends it with every request;
- why a route guard is **not** security;
- CSRF, and secrets that end up in your bundle.

Slides: [FrontendSecurity.pptx](Materials/FrontendSecurity.pptx). Notes: [FrontendSecurity.md](Materials/FrontendSecurity.md). Demo: [security-lab](Materials/Demos/security-lab/README.md), which works offline.

### NestJS: Spring Boot in TypeScript

json-server saves anything you send it: an empty title, negative likes, a username that's already taken. A real backend has rules. NestJS is a TypeScript backend framework built on the same ideas as the Spring Boot you know (controllers, services, dependency injection), and as Angular.

The demo serves the same posts as json-server did in Lectures 10 and 11, so the Lecture 11 app works with it as it is. The difference is that the server now answers with **400**, **404** and **409** when something is wrong.

Slides: [NestJS.pptx](Materials/NestJS.pptx). Notes: [NestJS.md](Materials/NestJS.md). Demo: [posts-api](Materials/Demos/posts-api/README.md).

### Beyond the basics

A short tour of what you will meet next, each with when you'd want it and the one command to start:

- server-side rendering and hydration;
- component libraries (Angular Material, the CDK and Angular Aria);
- translating an app into other languages;
- making it installable and usable offline (PWA);
- managing state in large apps.

Slides: [BeyondTheBasics.pptx](Materials/BeyondTheBasics.pptx). Notes: [BeyondTheBasics.md](Materials/BeyondTheBasics.md). Demo: [ssr-demo](Materials/Demos/ssr-demo/README.md).

## Running the demos

Each demo has its own README with the details. In short:

```bash
cd Materials/Demos/deploy-demo  && npm install && npm start             # json-server + the app
cd Materials/Demos/security-lab && npm install && npm start             # no backend needed
cd Materials/Demos/posts-api    && npm install && npm start             # the NestJS API on port 3000
cd Materials/Demos/ssr-demo     && npm install && npm run build && npm run serve:ssr:ssr-demo   # http://localhost:4000
```

To try the Lecture 11 app against the NestJS API:
1. start `posts-api`;
2. in the Lecture 11 solution, run `npm run app`, **not** `npm start`. `npm start` would also start json-server, and json-server and the API both want port 3000.

Everything here was built and tested with Angular 22.3, NestJS 12, MSW 3 and Spring Boot 4.2.

## Watch out for

- **CORS and JSON `POST`s.** A `POST` that sends JSON is checked by the browser first (a "preflight" request), just like `PUT`, `PATCH` and `DELETE`. `HttpClient.post(someObject)` sends exactly that, so your API's CORS setup must allow it.
- **Everything in your bundle is public.** An API key in your Angular code is readable by anyone who opens your site. Keys belong on a server.
- **Old tutorials.** Angular, MSW and NestJS all changed recently. Many tutorials, and many AI answers, still show the old way: `withIncrementalHydration()`, MSW's `onUnhandledRequest`, Jest in a new Nest project. If something in a tutorial doesn't compile, check the notes first.
- **Server-side rendering and unknown hosts.** If you add SSR, the server refuses hosts it doesn't know. List your domain in `allowedHosts`, or every request is answered with 400.
