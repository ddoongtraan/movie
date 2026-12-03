import { test, expect, type APIRequestContext } from "@playwright/test";
import { localDate } from "../helpers";

test.beforeEach(async ({ request }) => {
  // Các kiểm thử này thay đổi dữ liệu. Chỉ chạy khi được cho phép và API nằm trên máy cục bộ.
  const url = new URL(process.env.E2E_BASE_URL || "http://127.0.0.1:4173");
  expect(process.env.E2E_DISPOSABLE_DB, "Phải sử dụng cơ sở dữ liệu kiểm thử riêng").toBe("1");
  expect(["127.0.0.1", "localhost", "[::1]"]).toContain(url.hostname);
  expect((await request.get("/api/health")).ok()).toBeTruthy();
});

type Entity = { id: string };
async function create(request: APIRequestContext, path: string, data: object) {
  const response = await request.post(path, { data });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()).data as Entity;
}
async function remove(request: APIRequestContext, path: string) {
  expect((await request.delete(path)).status()).toBe(204);
}
async function fixture(request: APIRequestContext, run: (movie: Entity, cinema: Entity, show: Entity) => Promise<void>) {
  const stamp = crypto.randomUUID();
  const cinema = await create(request, "/api/cinemas", {name: "QA "+stamp, address:"QA", rooms:1});
  try {
    const movie = await create(request, "/api/movies", {title:"QA "+stamp, status:"NOW_SHOWING"});
    try {
      const show = await create(request, "/api/showtimes", {movieId:movie.id, cinemaId:cinema.id,date:localDate(2),time:"13:37",totalSeats:64});
      try { await run(movie, cinema, show); }
      finally { await remove(request, "/api/showtimes/"+show.id); }
    } finally { await remove(request, "/api/movies/"+movie.id); }
  } finally { await remove(request, "/api/cinemas/"+cinema.id); }
}

test("MOV CIN SHOW - Kiểm tra thêm, sửa, xóa phim, rạp, lịch chiếu và lịch trùng", async ({request}) => {
  await fixture(request, async (movie, cinema, show) => {
    expect((await request.post("/api/movies",{data:{title:""}})).status()).toBe(400);
    expect((await request.post("/api/cinemas",{data:{name:"",rooms:0}})).status()).toBe(400);
    const updated = await request.patch("/api/movies/"+movie.id,{data:{title:"QA renamed",rating:8}});
    expect(updated.ok()).toBeTruthy();
    expect((await (await request.get("/api/movies/"+movie.id)).json()).data).toMatchObject({title:"QA renamed",rating:8});
    const c = await request.patch("/api/cinemas/"+cinema.id,{data:{status:"MAINTENANCE",rooms:2}});
    expect(c.ok()).toBeTruthy();
    expect((await (await request.get("/api/cinemas")).json()).data).toEqual(expect.arrayContaining([expect.objectContaining({id:cinema.id,status:"MAINTENANCE",rooms:2})]));
    const duplicate = await request.post("/api/showtimes",{data:{movieId:movie.id,cinemaId:cinema.id,date:localDate(2),time:"13:37",totalSeats:64}});
    expect(duplicate.status()).toBe(409);
    const s = await request.patch("/api/showtimes/"+show.id,{data:{time:"14:37"}});
    expect(s.ok()).toBeTruthy();
    expect((await (await request.get("/api/showtimes/"+show.id)).json()).data.time).toBe("14:37");
    expect((await request.get("/api/movies/qa-nonexistent")).status()).toBe(404);
    expect((await request.get("/api/showtimes/qa-nonexistent")).status()).toBe(404);
  });
});

test("USR - Kiểm tra email trùng, dữ liệu không hợp lệ, phân quyền và khóa tài khoản", async ({request}) => {
  const email = "qa-"+crypto.randomUUID()+"@example.invalid";
  const user = await create(request,"/api/users",{name:"QA",email});
  try {
    expect((await request.post("/api/users",{data:{name:"QA",email:email.toUpperCase()}})).status()).toBe(409);
    expect((await request.post("/api/users",{data:{name:"QA",email:"invalid"}})).status()).toBe(400);
    expect((await request.patch("/api/users/"+user.id,{data:{role:"ADMIN",status:"LOCKED"}})).ok()).toBeTruthy();
    expect((await (await request.get("/api/users")).json()).data).toEqual(expect.arrayContaining([expect.objectContaining({id:user.id,role:"ADMIN",status:"LOCKED"})]));
  } finally { await remove(request,"/api/users/"+user.id); }
});

test("BOOK API NFR - Kiểm tra đặt ghế đồng thời, giá vé do máy chủ tính và thanh toán", async ({request}) => {
  await fixture(request, async (movie, cinema, show) => {
    const emails = [0,1].map(i=>"qa-"+crypto.randomUUID()+"-"+i+"@example.invalid");
    try {
      const responses = await Promise.all(emails.map(customerEmail=>request.post("/api/bookings",{data:{movieId:movie.id,cinemaId:cinema.id,showtimeId:show.id,seats:["A1"],customerName:"QA",customerEmail,total:1}})));
      expect(responses.map(r=>r.status()).sort()).toEqual([201,409]);
      const winner = (await responses.find(r=>r.status()===201)!.json()).data;
      expect(winner.total).toBe(95000);
      const state = (await (await request.get("/api/showtimes/"+show.id)).json()).data;
      expect(state.soldSeats).toEqual(["A1"]);
      expect(state.availableSeats).toBe(63);
      expect((await request.post("/api/bookings/"+winner.id+"/pay")).ok()).toBeTruthy();
      const bookings = (await (await request.get("/api/bookings")).json()).data;
      expect(bookings.find((b:Entity)=>b.id===winner.id).status).toBe("PAID");
    } finally {
      const bookings = (await (await request.get("/api/bookings")).json()).data;
      for(const b of bookings) if(emails.includes(b.customerEmail)) await remove(request,"/api/bookings/"+b.id);
      const users = (await (await request.get("/api/users")).json()).data;
      for(const u of users) if(emails.includes(u.email)) await remove(request,"/api/users/"+u.id);
    }
  });
});
