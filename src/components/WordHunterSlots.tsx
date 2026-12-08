export function WordHunterSlots({ pattern, response }: { pattern: string; response: string }) {
  const input = Array.from(response);
  const display = Array.from(pattern);
  const words = display.join('').split(/ +/);
  let offset = 0;

  return (
    <div className="mb-4 flex flex-wrap gap-x-3 gap-y-2" aria-hidden="true">
      {words.map((word, index) => {
        const start = offset;
        offset += Array.from(word).length + 1;
        return (
          <div className="flex max-w-full flex-wrap gap-1" key={index}>
            {Array.from(word).map((character, letter) => {
              const slot = character === '•' || /[\p{L}\p{N}]/u.test(character);
              return <span key={letter} className={slot
                ? 'grid h-10 w-7 place-items-center rounded-md border-2 border-sky-200 bg-white font-mono text-base font-bold uppercase text-sky-950 sm:w-9'
                : 'grid h-10 min-w-4 place-items-center font-mono text-sm text-sky-800'}>
                {slot ? input[start + letter] : character}
              </span>;
            })}
          </div>
        );
      })}
    </div>
  );
}
