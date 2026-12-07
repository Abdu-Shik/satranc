import { createBrowserRouter, RouterProvider } from "react-router";
import { GameList } from "./routes/GameList";
import { Home } from "./routes/Home";
import { Review } from "./routes/Review";
import { Layout } from "./ui/Layout";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/u/:username", element: <GameList /> },
      { path: "/u/:username/game/:gameId", element: <Review /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
