const ringSizes = [
  { us: "5", diameter: "15.7", circumference: "49.0" },
  { us: "6", diameter: "16.5", circumference: "51.9" },
  { us: "7", diameter: "17.3", circumference: "54.4" },
  { us: "8", diameter: "18.1", circumference: "57.0" },
  { us: "9", diameter: "18.9", circumference: "59.5" },
  { us: "10", diameter: "19.8", circumference: "62.1" },
  { us: "11", diameter: "20.6", circumference: "64.6" },
  { us: "12", diameter: "21.4", circumference: "67.2" }
];

export default function RingSizeGuide() {
  return (
    <details className="group mt-8 border-t border-[#E3DDD2] pt-4">
      <summary className="flex cursor-pointer list-none items-center justify-between font-serif text-title uppercase tracking-[0.08em] text-[#201E1C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#201E1C] [&::-webkit-details-marker]:hidden">
        Ring size guide
        <span
          aria-hidden="true"
          className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174] transition-transform group-open:rotate-180"
        >
          Show
        </span>
      </summary>

      <div className="mt-4 space-y-3 font-sans text-xs leading-relaxed text-[#665D50]">
        <p>
          Measure the inside diameter of a ring you already own, or wrap a strip of paper around your finger and
          compare its length with the circumference below.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[#4A443C]">
            <caption className="sr-only">
              Approximate US ring sizes with inside diameter and circumference in millimetres
            </caption>
            <thead>
              <tr className="border-b border-[#D8D0C3]">
                <th scope="col" className="py-2 pr-4 text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                  US size
                </th>
                <th scope="col" className="py-2 pr-4 text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                  Diameter
                </th>
                <th scope="col" className="py-2 text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                  Circumference
                </th>
              </tr>
            </thead>
            <tbody>
              {ringSizes.map((size) => (
                <tr key={size.us} className="border-b border-[#E3DDD2]">
                  <th scope="row" className="py-2 pr-4 font-medium text-[#201E1C]">
                    {size.us}
                  </th>
                  <td className="price-spacing py-2 pr-4">{size.diameter} mm</td>
                  <td className="price-spacing py-2">{size.circumference} mm</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Measure at the end of the day when fingers are warm. If you are between sizes, choose the larger size.
        </p>
      </div>
    </details>
  );
}
