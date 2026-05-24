import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Calendar, User, Stethoscope } from 'lucide-react';
import { format } from 'date-fns';

const STATUS_STYLES = {
  draft:     'bg-muted text-muted-foreground',
  sent:      'bg-blue-100 text-blue-700',
  paid:      'bg-emerald-100 text-emerald-700',
  overdue:   'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-500',
};

export default function InvoiceDetailDialog({ invoice, onClose, onMarkPaid, onStatusChange, canEdit }) {
  if (!invoice) return null;

  const inv = invoice;
  const invNum = inv.invoice_number || `INV-${inv.id?.slice(-6).toUpperCase()}`;

  return (
    <Dialog open={!!invoice} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="font-mono text-base">{invNum}</DialogTitle>
            <Badge className={STATUS_STYLES[inv.status] || STATUS_STYLES.draft}>{inv.status}</Badge>
          </div>
        </DialogHeader>

        <div className="space-y-5 py-1">
          {/* Meta */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <User className="w-4 h-4" />
              <span className="font-medium text-foreground">{inv.patient_name}</span>
            </div>
            {inv.provider_name && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Stethoscope className="w-4 h-4" />
                <span>{inv.provider_name}</span>
              </div>
            )}
            {inv.due_date && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>Due: {format(new Date(inv.due_date), 'MMM d, yyyy')}</span>
              </div>
            )}
            {inv.appointment_type && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <span className="capitalize">{inv.appointment_type.replace(/_/g, ' ')}</span>
              </div>
            )}
          </div>

          {/* Line Items */}
          {inv.line_items?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Line Items</p>
              <div className="rounded-lg border border-border overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="text-left px-3 py-2 text-xs text-muted-foreground font-medium">Description</th>
                      <th className="text-center px-3 py-2 text-xs text-muted-foreground font-medium">Qty</th>
                      <th className="text-right px-3 py-2 text-xs text-muted-foreground font-medium">Price</th>
                      <th className="text-right px-3 py-2 text-xs text-muted-foreground font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {inv.line_items.map((item, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 text-foreground">{item.description}</td>
                        <td className="px-3 py-2 text-center text-muted-foreground">{item.quantity}</td>
                        <td className="px-3 py-2 text-right text-muted-foreground">${Number(item.unit_price).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right font-medium">${(item.quantity * item.unit_price).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end gap-8 mt-3 text-sm border-t border-border pt-3">
                <span className="text-muted-foreground">Total</span>
                <span className="font-bold text-foreground text-base">${Number(inv.total || 0).toFixed(2)}</span>
              </div>
            </div>
          )}

          {inv.paid_date && (
            <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 rounded-lg px-3 py-2 text-sm">
              <CheckCircle2 className="w-4 h-4" />
              <span>Paid on {format(new Date(inv.paid_date), 'MMMM d, yyyy')}</span>
            </div>
          )}

          {inv.notes && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Notes</p>
              <p className="text-sm text-muted-foreground">{inv.notes}</p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          {canEdit && inv.status !== 'paid' && inv.status !== 'cancelled' && (
            <>
              <Button variant="outline" size="sm" className="text-xs" onClick={() => onStatusChange('cancelled')}>
                Cancel Invoice
              </Button>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs" onClick={onMarkPaid}>
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Mark as Paid
              </Button>
            </>
          )}
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}