import { createBrowserRouter, RouterProvider } from "react-router";
import { GameList } from "./routes/GameList";
import { Home } from "./routes/Home";
import { Layout } from "./ui/Layout";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/u/:username", element: <GameList /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
