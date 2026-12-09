'use client';

import type { FaqEntry } from '@/components/types';
import { FaqItem } from '@/components/block/faqItem';

export function FaqSection({
  faqs,
  zipCode,
}: {
  faqs: FaqEntry[];
  zipCode: string;
}) {

  return (
    <section className="relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] w-screen bg-black px-4 py-16 text-white lg:px-8">
      <div className="mx-auto max-w-4xl">
        <h2 className="mb-8 text-center text-2xl font-black text-white md:text-3xl">
          Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          {faqs.map((faq) => (
            <FaqItem
              key={faq.question}
              question={faq.question}
              answer={faq.answer.replace('{zip}', zipCode)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
