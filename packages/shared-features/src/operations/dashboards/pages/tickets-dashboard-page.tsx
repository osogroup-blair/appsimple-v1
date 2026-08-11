import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@appsimple/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@appsimple/ui";
import { Badge } from "@appsimple/ui";
import { useEffect, useState } from "react";
import { getScopedTickets, type TicketMock } from "../api/mock-dashboards";
import { Button } from "@appsimple/ui";
import { MessageCircle } from "lucide-react";
import { APP_ID } from '../../../config/env';

export function TicketsDashboardPage() {
  const [tickets, setTickets] = useState<TicketMock[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getScopedTickets(APP_ID).then(data => {
      setTickets(data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6" data-testid="page-tickets-dashboard">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Support Tickets</h1>
        <p className="text-muted-foreground">Read, filter, and reply to user support tickets originating from your app.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Tickets</CardTitle>
          <CardDescription>Fetched from Gateway (`/api/v1/apps/{"{appId}"}/tickets`)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table data-testid="table-tickets" data-state={loading ? "loading" : "ready"}>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={5} className="text-center">Loading tickets...</TableCell></TableRow>
                ) : tickets.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center">No tickets found.</TableCell></TableRow>
                ) : (
                  tickets.map(ticket => (
                    <TableRow key={ticket.id} data-testid={`row-ticket-${ticket.id}`}>
                      <TableCell className="font-medium">{ticket.userEmail}</TableCell>
                      <TableCell>{ticket.subject}</TableCell>
                      <TableCell>
                        <Badge variant={ticket.status === 'Open' ? 'default' : 'secondary'}>
                          {ticket.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{ticket.createdAt}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" className="gap-2" data-testid={`btn-reply-ticket-${ticket.id}`}>
                          <MessageCircle className="w-4 h-4" /> Reply
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
