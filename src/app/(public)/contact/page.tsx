'use client';

import React, { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error('Please fill in all required fields.');
      return;
    }
    toast.success('Message received! Our marketplace support team will reply within 24 hours.');
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#0E5A46]">
            Contact &amp; Support
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#141917]">
            How can we help you?
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5B645F]">
            Questions about seller verification, order disputes, refunds, or listing moderation?
            Reach out to the Bechedaw.com moderation team directly.
          </p>

          <div className="mt-8 space-y-4">
            {[
              { icon: <MapPin className="h-4 w-4 text-[#0E5A46]" />, label: 'Office', val: 'Road 11, Banani, Dhaka, Bangladesh' },
              { icon: <Mail className="h-4 w-4 text-[#0E5A46]" />, label: 'Email', val: 'support@bechedaw.com' },
              { icon: <Phone className="h-4 w-4 text-[#0E5A46]" />, label: 'Hotline', val: '+880 9612-004820' },
              { icon: <Clock className="h-4 w-4 text-[#0E5A46]" />, label: 'Support Hours', val: 'Sat–Thu, 9:00 AM – 8:00 PM BST' },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-start gap-3 rounded-2xl border border-[#E4DFD4] bg-white p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E6F2EE]">
                  {row.icon}
                </div>
                <div>
                  <div className="text-xs font-bold text-[#5B645F]">{row.label}</div>
                  <div className="text-sm font-bold text-[#141917]">{row.val}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-[#E4DFD4] bg-white p-7 sm:p-9 space-y-4"
          >
            <h2 className="text-xl font-extrabold text-[#141917]">Send us a message</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-[#5B645F]">Your Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3.5 text-sm focus:border-[#0E5A46] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5B645F]">Email Address *</label>
                <input
                  type="email"
                  required
                  suppressHydrationWarning
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3.5 text-sm focus:border-[#0E5A46] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-[#5B645F]">Subject</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Order inquiry, Seller approval, Feedback..."
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3.5 text-sm focus:border-[#0E5A46] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#5B645F]">Message *</label>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question or issue..."
                className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] p-3.5 text-sm focus:border-[#0E5A46] focus:outline-none"
              />
            </div>
            <Button size="lg" type="submit">
              <Send className="h-4 w-4" /> Send Message
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
