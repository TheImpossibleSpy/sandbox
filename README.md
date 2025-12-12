# Pixel Sandbox

A simple pixel sandbox game running in the browser. 

## Description

This is a lightweight falling sand simulation inspired by games like Sandboxels. It features a responsive pixelated canvas where elements interact with each other.

### Elements

*   **Sand**: Yellow. Falls down under gravity and piles up. Flows diagonally if blocked.
*   **Water**: Blue. Falls down and spreads horizontally.
*   **Wall**: Grey. Static obstacle.
*   **Eraser**: Removes pixels.

## Controls

*   **Left Click / Touch**: Place the selected element.
*   **Right Click**: Erase.
*   **Toolbar**: Select elements at the top of the screen.

## Local Development

1.  Clone this repository.
2.  Open `index.html` in your web browser.
3.  No build step or server is required, as it uses pure HTML/CSS/JS.

## Deployment on Cloudflare Pages

1.  Push this code to a GitHub repository.
2.  Log in to the Cloudflare Dashboard and go to **Workers & Pages**.
3.  Click **Create Application** > **Pages** > **Connect to Git**.
4.  Select your repository.
5.  **Build settings**:
    *   **Framework preset**: None
    *   **Build command**: (Leave empty)
    *   **Build output directory**: (Leave empty or set to root `/`)
6.  Click **Save and Deploy**.

The game will be live at your `*.pages.dev` URL.
