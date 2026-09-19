import { expect, test } from "@playwright/test";
import { apiJson } from "../helpers";

test.describe("Cinema API", () => {
  test("health và ping trả về thành công", async ({ request }) => {
    const health = await apiJson<{ ok: boolean }>(request, "/api/health");
    expect(health.ok).toBeTruthy();

    const ping = await request.get("/api/ping");
    expect(ping.ok()).toBeTruthy();
    const body = (await ping.json()) as { message: string };
    expect(body.message).toBeTruthy();
  });

  test("lấy danh sách phim, rạp và suất chiếu", async ({ request }) => {
    const movies = await apiJson<{ data: Array<{ id: string; title: string }> }>(request, "/api/movies");
    expect(movies.data.length).toBeGreaterThan(0);
    expect(movies.data[0].title).toBeTruthy();

    const movie = await apiJson<{ data: { id: string; title: string } }>(
      request,
      `/api/movies/${movies.data[0].id}`,
    );
    expect(movie.data.id).toBe(movies.data[0].id);

    const cinemas = await apiJson<{ data: Array<{ id: string; name: string }> }>(request, "/api/cinemas");
    expect(cinemas.data.length).toBeGreaterThan(0);

    const showtimes = await apiJson<{ data: Array<{ id: string }> }>(request, "/api/showtimes");
    expect(showtimes.data.length).toBeGreaterThan(0);
  });

  test("thống kê dashboard có đủ các chỉ số", async ({ request }) => {
    const stats = await apiJson<{
      data: {
        ticketsToday: number;
        revenue: number;
        showingMovies: number;
        users: number;
        revenueByDay: number[];
      };
    }>(request, "/api/stats");

    expect(stats.data.showingMovies).toBeGreaterThanOrEqual(0);
    expect(stats.data.users).toBeGreaterThanOrEqual(0);
    expect(stats.data.revenueByDay).toHaveLength(7);
  });
});
