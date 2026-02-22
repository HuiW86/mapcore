import { describe, it, expect, vi } from "vitest";
import { DisposeBag } from "../disposeBag";

describe("DisposeBag", () => {
  it("disposes in LIFO order", () => {
    const bag = new DisposeBag();
    const order: number[] = [];

    bag.add(() => order.push(1));
    bag.add(() => order.push(2));
    bag.add(() => order.push(3));

    bag.dispose();

    expect(order).toEqual([3, 2, 1]);
  });

  it("swallows errors during cleanup so all disposers run", () => {
    const bag = new DisposeBag();
    const first = vi.fn();
    const third = vi.fn();

    bag.add(first);
    bag.add(() => {
      throw new Error("boom");
    });
    bag.add(third);

    expect(() => bag.dispose()).not.toThrow();
    // Both first and third should still run despite the error in between
    expect(first).toHaveBeenCalled();
    expect(third).toHaveBeenCalled();
  });

  it("can add multiple disposers", () => {
    const bag = new DisposeBag();
    const a = vi.fn();
    const b = vi.fn();

    bag.add(a);
    bag.add(b);
    bag.dispose();

    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });

  it("dispose() clears the list so a second call is a no-op", () => {
    const bag = new DisposeBag();
    const fn = vi.fn();

    bag.add(fn);
    bag.dispose();
    bag.dispose();

    expect(fn).toHaveBeenCalledTimes(1);
  });
});
