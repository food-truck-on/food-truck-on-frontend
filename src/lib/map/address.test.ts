import { describe, expect, it } from "vitest";
import { pickAddress } from "./address";

describe("pickAddress", () => {
  it("도로명 주소가 있으면 도로명을 고른다 — 실제 응답은 type이 소문자다", () => {
    expect(
      pickAddress({
        response: {
          status: "OK",
          result: [
            { type: "parcel", text: "서울특별시 중구 태평로1가 31" },
            { type: "road", text: "서울특별시 중구 세종대로 110" },
          ],
        },
      }),
    ).toBe("서울특별시 중구 세종대로 110");
  });

  it("가이드처럼 대문자로 와도 고른다", () => {
    expect(
      pickAddress({
        response: {
          status: "OK",
          result: [
            { type: "PARCEL", text: "서울특별시 중구 태평로1가 31" },
            { type: "ROAD", text: "서울특별시 중구 세종대로 110" },
          ],
        },
      }),
    ).toBe("서울특별시 중구 세종대로 110");
  });

  it("도로명이 없으면 지번을 고른다", () => {
    expect(
      pickAddress({
        response: { status: "OK", result: [{ type: "PARCEL", text: "경기도 양평군 양서면 1" }] },
      }),
    ).toBe("경기도 양평군 양서면 1");
  });

  it("도로명 글자가 비어 있으면 지번으로 넘어간다", () => {
    expect(
      pickAddress({
        response: {
          status: "OK",
          result: [
            { type: "ROAD", text: "  " },
            { type: "PARCEL", text: "서울특별시 마포구 동교동 165" },
          ],
        },
      }),
    ).toBe("서울특별시 마포구 동교동 165");
  });

  it("주소가 없거나 오류면 null", () => {
    expect(pickAddress({ response: { status: "NOT_FOUND" } })).toBeNull();
    expect(pickAddress({ response: { status: "ERROR" } })).toBeNull();
    expect(pickAddress({ response: { status: "OK", result: [] } })).toBeNull();
    expect(pickAddress({})).toBeNull();
  });
});
